import type { Sdk } from "@bbf/sdk";
import type { BlockType } from "@bbf/schema/types";
import type { Registry } from "@zoobzio/blocks";
import type { BlockRenderers } from "@zoobzio/vue/types/components/blocks";
import type {} from "#layers/bbf/app/types/blocks";

import { BLOCKS, blockAnswer } from "@bbf/schema";
import { defineAdapter } from "@zoobzio/blocks";
import { FORM_FIELD_REGISTRY } from "@zoobzio/form";

import { usePress } from "#imports";
import BlockHeader from "#layers/bbf/app/components/blocks/BlockHeader.vue";

/**
 * The renderers the site has of its own, under the keys its blocks name:
 * what the blocks of a page and the admin's builder are handed, over
 * Foundation's. A block Foundation has no renderer for is added in three
 * places: its payload and props in `@bbf/schema`, under `BLOCKS`; its
 * renderer's key in `types/blocks.ts` and its component here; and its
 * adapter below.
 */
export const SITE_RENDERERS: BlockRenderers = {
  header: { component: BlockHeader },
};

/*
 * What a block's form asks for that its schema has no word for: the
 * paragraph of a hero is written in a box of several lines, and what a
 * block of text holds in an editor of rich text, which writes the HTML
 * the block keeps.
 */
FORM_FIELD_REGISTRY.add(BLOCKS.hero.payload.shape.description, {
  control: "textarea",
  rows: 4,
});
FORM_FIELD_REGISTRY.add(BLOCKS.prose.payload.shape.body, {
  control: "richtext",
});

/**
 * The blocks the site has, as a blocks service takes them: each under the
 * type a block is stored by, tied to the renderer that draws it, with the
 * schema of what the admin writes of it and the name the builder lists it
 * by.
 *
 * A block is answered by the API, with what its renderer draws: the
 * adapter asks for nothing else, and holds none of the church's records
 * itself. The site never asks this way, since a page comes with every
 * block of it answered; the admin's builder does, as a block is written.
 *
 * A client is of the request it is made in, so the adapters are made in
 * setup, as the client is.
 */
export const useSiteAdapters = (): Registry => {
  const api: Sdk = usePress("api");

  /** What the API answers a block of a type with: its renderer's props, unread. */
  const ask = async (type: BlockType, payload: unknown): Promise<unknown> => {
    const answer = await api.web.blocks.answer({
      body: { type, payload: payload as never },
    });
    return blockAnswer.parse(answer).props;
  };

  return {
    hero: defineAdapter({
      renderer: BLOCKS.hero.renderer,
      schema: BLOCKS.hero.payload,
      label: "admin.blocks.hero",
      description: "admin.blocks.heroDescription",
      draw: { media: "end" },
      fetch: async (payload) =>
        BLOCKS.hero.props.parse(await ask("hero", payload)),
    }),
    header: defineAdapter({
      renderer: BLOCKS.header.renderer,
      schema: BLOCKS.header.payload,
      label: "admin.blocks.header",
      description: "admin.blocks.headerDescription",
      fetch: async (payload) =>
        BLOCKS.header.props.parse(await ask("header", payload)),
    }),
    prose: defineAdapter({
      renderer: BLOCKS.prose.renderer,
      schema: BLOCKS.prose.payload,
      label: "admin.blocks.prose",
      description: "admin.blocks.proseDescription",
      fetch: async (payload) =>
        BLOCKS.prose.props.parse(await ask("prose", payload)),
    }),
    // An event's time is the church's own, written as if it were UTC: the
    // list formats it in UTC, so it reads the same wherever the reader is.
    events: defineAdapter({
      renderer: BLOCKS.events.renderer,
      schema: BLOCKS.events.payload,
      label: "admin.blocks.events",
      description: "admin.blocks.eventsDescription",
      draw: { time: { zone: "UTC", date: "full", time: "short" } },
      fetch: async (payload) =>
        BLOCKS.events.props.parse(await ask("events", payload)),
    }),
    sermons: defineAdapter({
      renderer: BLOCKS.sermons.renderer,
      schema: BLOCKS.sermons.payload,
      label: "admin.blocks.sermons",
      description: "admin.blocks.sermonsDescription",
      draw: { columns: "3" },
      fetch: async (payload) =>
        BLOCKS.sermons.props.parse(await ask("sermons", payload)),
    }),
  };
};
