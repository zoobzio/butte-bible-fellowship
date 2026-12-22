import type { Sdk } from "@bbf/sdk";
import type { BlockRenderers } from "@zoobzio/vue/types/components/blocks";
import type { Root } from "hast";
import type {} from "#layers/bbf/app/types/blocks";

import { toOutlined } from "@bbf/utils/dto/document";
import { toCalendarEvent } from "@bbf/utils/dto/event";
import { toContent } from "@bbf/utils/hast";
import { fromHtml, toHtml } from "@bbf/utils/vm/hast";
import { defineAdapter } from "@zoobzio/blocks";
import { FORM_FIELD_REGISTRY } from "@zoobzio/form";
import {
  defineCalendarBlock,
  defineTimelineBlock,
} from "@zoobzio/nuxt/utils/datasets";
import { dayOf, expand, utc, zoned } from "@zoobzio/time";
import { z } from "zod";

import { usePress } from "#imports";
import BlockHeader from "#layers/bbf/app/components/blocks/BlockHeader.vue";
import BlockProse from "#layers/bbf/app/components/blocks/BlockProse";
import BlockSermons from "#layers/bbf/app/components/blocks/BlockSermons";
import { TIME_ZONE } from "#layers/bbf/shared/constants/time";
import { thumbnail, watch } from "#layers/bbf/shared/utils/sermons";

/**
 * The renderers the site has of its own, over Foundation's: a header,
 * rich text that lists its contents as the site does, and a timeline that
 * draws a sermon as the site and the admin list one. The header is
 * edited where it is drawn, as Foundation's own hero and rich text are.
 */
export const SITE_RENDERERS: BlockRenderers = {
  header: { component: BlockHeader, editable: true },
  prose: { component: BlockProse },
  timeline: { component: BlockSermons },
};

/* What the admin writes of each block: the schema its form is read from. */

/** Rich text, written in the editor and stored as HTML. */
const rich = () =>
  z.string().register(FORM_FIELD_REGISTRY, { control: "richtext" });

/** Rich text as the editor wrote it where it is drawn, as the HTML a block stores. */
const written = (tree: Root) =>
  toHtml({ type: "root", children: tree.children.flatMap(toContent) });

/** A call to action: what it says, and where it leads. */
const action = z.object({ label: z.string(), to: z.string() }).optional();

/** A call to action as it is drawn: none for one left empty. */
const acted = (written: z.infer<typeof action>) =>
  written?.label && written.to ? written : undefined;

const hero = z.object({
  body: rich(),
  image: z.object({ src: z.string(), alt: z.string() }).optional(),
  action,
});

const header = z.object({
  title: z.string().min(1),
  description: z.string().optional(),
});

const prose = z.object({ body: rich() });

const events = z.object({
  heading: z.string().optional(),
  days: z.int().min(1).max(31).default(7),
  action,
});

const sermons = z.object({
  heading: z.string().optional(),
  limit: z.int().min(1).max(12).default(3),
  action,
});

/** The day a sermon was preached, in words. A calendar day, so UTC keeps it. */
const preached = new Intl.DateTimeFormat("en-US", {
  dateStyle: "long",
  timeZone: "UTC",
});

/**
 * The blocks the site has, each under the `type` a block is stored by:
 * what the admin writes of it, the renderer that draws it, and the fetch
 * that answers what is written with what the renderer draws. A block
 * whose payload is what it draws has a `write` too, the other way, so
 * the admin edits it where it is drawn; one that draws what the API
 * lists is edited through its form alone. The client is of the request
 * it is made in, so the adapters are made in setup.
 */
export const useSiteAdapters = () => {
  const api: Sdk = usePress("api");

  return {
    hero: defineAdapter({
      renderer: "hero",
      schema: hero,
      label: "admin.blocks.hero",
      description: "admin.blocks.heroDescription",
      draw: { media: "end" },
      fetch: ({ body, image, action }) => {
        const link = acted(action);
        return {
          body: fromHtml(body),
          media: image?.src ? image : undefined,
          actions: link ? [link] : [],
        };
      },
      write: (payload, props) => ({
        ...payload,
        ...(props.body && { body: written(props.body) }),
        ...("media" in props && { image: props.media }),
      }),
    }),
    header: defineAdapter({
      renderer: "header",
      schema: header,
      label: "admin.blocks.header",
      description: "admin.blocks.headerDescription",
      fetch: ({ title, description }) => ({
        title,
        description: description || undefined,
      }),
      write: (payload, props) => ({
        ...payload,
        ...(props.title && { title: props.title }),
        ...("description" in props && { description: props.description }),
      }),
    }),
    // Every heading has an id, which the block's table of contents links to:
    // the editor writes none, so each is given again as what it wrote is fetched.
    prose: defineAdapter({
      renderer: "prose",
      schema: prose,
      label: "admin.blocks.prose",
      description: "admin.blocks.proseDescription",
      fetch: ({ body }) => ({
        tree: { type: "root" as const, children: toOutlined(fromHtml(body)) },
      }),
      write: (payload, { tree }) => ({
        ...payload,
        ...(tree && { body: written(tree) }),
      }),
    }),
    // The events of the days from today on, at the church: an entry for
    // each time one is held, the earliest first.
    events: defineAdapter({
      renderer: "list",
      schema: events,
      label: "admin.blocks.events",
      description: "admin.blocks.eventsDescription",
      draw: { time: { zone: TIME_ZONE, date: "full", time: "short" } },
      fetch: async ({ heading, days = 7, action }) => {
        const today = dayOf(new Date(), TIME_ZONE);
        const from = zoned(`${today}T00:00:00`, TIME_ZONE);
        const listed = await api.web.events.list({ query: { from: today } });
        const held = expand(
          listed.map((event) => toCalendarEvent(event, TIME_ZONE)),
          { start: utc(from), end: utc(from.add({ days })) },
          TIME_ZONE,
        );
        return {
          heading: heading || undefined,
          items: held.map(({ occurrence }) => ({
            key: occurrence.key,
            title: occurrence.entry.title ?? "",
            time: occurrence.start,
            link: { to: `/events/${occurrence.uid}` },
          })),
          action: acted(action),
        };
      },
    }),
    // The church's calendar: the events the app was built with, read in
    // the visitor's browser.
    calendar: defineCalendarBlock({
      label: "admin.blocks.calendar",
      description: "admin.blocks.calendarDescription",
      datasets: ["events"],
    }),
    // The sermons the app was built with, the latest first, a month to a
    // group, read a batch at a time in the visitor's browser.
    timeline: defineTimelineBlock({
      label: "admin.blocks.timeline",
      description: "admin.blocks.timelineDescription",
      datasets: ["sermons"],
      draw: { group: "month" },
    }),
    // The latest sermons, each a card under its picture, its title
    // leading to its recording.
    sermons: defineAdapter({
      renderer: "cards",
      schema: sermons,
      label: "admin.blocks.sermons",
      description: "admin.blocks.sermonsDescription",
      draw: { columns: "3" },
      fetch: async ({ heading, limit = 3, action }) => {
        const latest = await api.web.sermons.list({ query: { limit } });
        return {
          heading: heading || undefined,
          items: latest.map((sermon) => {
            const picture = thumbnail(sermon, "hqdefault");
            return {
              key: sermon.slug,
              eyebrow: preached.format(new Date(`${sermon.date}T00:00:00Z`)),
              title: sermon.title,
              subtitle: sermon.speaker,
              media: picture ? { src: picture, alt: "" } : undefined,
              link: sermon.video ? { to: watch(sermon.video) } : undefined,
            };
          }),
          action: acted(action),
        };
      },
    }),
  };
};
