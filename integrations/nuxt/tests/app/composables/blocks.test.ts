import { afterEach, describe, expect, it, vi } from "vitest";

import { useNuxtApp } from "#imports";
import BlockHeader from "#layers/bbf/app/components/blocks/BlockHeader.vue";
import BlockProse from "#layers/bbf/app/components/blocks/BlockProse";
import BlockSermons from "#layers/bbf/app/components/blocks/BlockSermons";
import {
  SITE_RENDERERS,
  useSiteAdapters,
} from "#layers/bbf/app/composables/blocks";

const { $t } = useNuxtApp();

/** What an adapter answers what is written of its block with. */
const answer = (
  type: keyof ReturnType<typeof useSiteAdapters>,
  payload: object,
) => useSiteAdapters()[type].fetch(payload as never, undefined as never);

afterEach(() => {
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

describe("SITE_RENDERERS", () => {
  it("holds the component of each renderer the site has of its own", () => {
    expect(SITE_RENDERERS).toEqual({
      header: { component: BlockHeader, editable: true },
      prose: { component: BlockProse },
      timeline: { component: BlockSermons },
    });
  });
});

describe("useSiteAdapters", () => {
  it("ties each block the site has to the renderer that draws it", () => {
    const adapters = useSiteAdapters();
    expect(
      Object.entries(adapters).map(([type, adapter]) => [
        type,
        adapter.renderer,
      ]),
    ).toEqual([
      ["hero", "hero"],
      ["header", "header"],
      ["prose", "prose"],
      ["events", "list"],
      ["calendar", "calendar"],
      ["timeline", "timeline"],
      ["sermons", "cards"],
    ]);
  });

  it("names and describes each block by a message of the prose", () => {
    const blocks = $t.admin.blocks as unknown as Record<string, () => string>;
    for (const [type, adapter] of Object.entries(useSiteAdapters())) {
      expect(adapter.label, type).toBe(`admin.blocks.${type}`);
      expect(blocks[type]!(), type).toEqual(expect.any(String));
      expect(adapter.description, type).toBe(`admin.blocks.${type}Description`);
      expect(blocks[`${type}Description`]!(), type).toEqual(expect.any(String));
    }
  });

  it("draws the hero with its picture after its words, the events in the church's own time, and the sermons three across", () => {
    const adapters = useSiteAdapters();
    expect(adapters.hero.draw).toEqual({ media: "end" });
    expect(adapters.events.draw).toEqual({
      time: { zone: "America/Los_Angeles", date: "full", time: "short" },
    });
    expect(adapters.sermons.draw).toEqual({ columns: "3" });
    expect(adapters.prose.draw).toBeUndefined();
    expect(adapters.header.draw).toBeUndefined();
  });

  it("holds what is written of a block to its schema, the days and the limit their defaults", () => {
    const { hero, header, events, sermons } = useSiteAdapters();
    expect(hero.schema.safeParse({}).success).toBe(false);
    expect(hero.schema.parse({ body: "<h1>Welcome</h1>" })).toEqual({
      body: "<h1>Welcome</h1>",
    });
    expect(header.schema.safeParse({ title: "" }).success).toBe(false);
    expect(events.schema.parse({})).toEqual({ days: 7 });
    expect(events.schema.safeParse({ days: 32 }).success).toBe(false);
    expect(sermons.schema.parse({})).toEqual({ limit: 3 });
    expect(sermons.schema.safeParse({ limit: 13 }).success).toBe(false);
  });

  it("draws a hero's words as the tree of what was written, with its picture and its button", async () => {
    expect(
      await answer("hero", {
        body: "<h1>Discover God’s <em>Love</em></h1><p>Join us.</p>",
        image: { src: "/images/church.jpg", alt: "" },
        action: { label: "Learn More", to: "/about-us" },
      }),
    ).toEqual({
      body: {
        type: "root",
        children: [
          {
            type: "element",
            tagName: "h1",
            properties: {},
            children: [
              { type: "text", value: "Discover God’s " },
              {
                type: "element",
                tagName: "em",
                properties: {},
                children: [{ type: "text", value: "Love" }],
              },
            ],
          },
          {
            type: "element",
            tagName: "p",
            properties: {},
            children: [{ type: "text", value: "Join us." }],
          },
        ],
      },
      media: { src: "/images/church.jpg", alt: "" },
      actions: [{ label: "Learn More", to: "/about-us" }],
    });
  });

  it("draws no picture and no button of a hero whose form left them empty", async () => {
    expect(
      await answer("hero", {
        body: "",
        image: { src: "", alt: "" },
        action: { label: "Learn More", to: "" },
      }),
    ).toEqual({
      body: { type: "root", children: [] },
      media: undefined,
      actions: [],
    });
  });

  it("writes what was edited of a hero where it is drawn into what is stored of it: its words as HTML, and its picture", () => {
    const { hero } = useSiteAdapters();
    const stored = {
      body: "<h1>Welcome</h1>",
      image: { src: "/images/church.jpg", alt: "" },
      action: { label: "Learn More", to: "/about-us" },
    };
    expect(
      hero.write!(stored, {
        body: {
          type: "root",
          children: [
            {
              type: "element",
              tagName: "h1",
              properties: {},
              children: [{ type: "text", value: "Discover" }],
            },
          ],
        },
      }),
    ).toEqual({ ...stored, body: "<h1>Discover</h1>" });
    expect(
      hero.write!(stored, { media: { src: "/images/arch.jpg", alt: "Arch" } }),
    ).toEqual({ ...stored, image: { src: "/images/arch.jpg", alt: "Arch" } });
    // A picture that was taken away is there, and undefined.
    expect(hero.write!(stored, { media: undefined }).image).toBeUndefined();
    expect(hero.write!(stored, {})).toEqual(stored);
  });

  it("writes a header's title and its line as they were edited, the line taken away where it was emptied", () => {
    const { header } = useSiteAdapters();
    const stored = { title: "About Us", description: "A canvas." };
    expect(header.write!(stored, { title: "Who We Are" })).toEqual({
      title: "Who We Are",
      description: "A canvas.",
    });
    expect(header.write!(stored, { description: "A clean one." })).toEqual({
      title: "About Us",
      description: "A clean one.",
    });
    expect(
      header.write!(stored, { description: undefined }).description,
    ).toBeUndefined();
  });

  it("writes rich text as the HTML of the tree it was edited to", () => {
    const { prose } = useSiteAdapters();
    expect(
      prose.write!(
        { body: "<p>Read on.</p>" },
        {
          tree: {
            type: "root",
            children: [
              {
                type: "element",
                tagName: "h2",
                properties: {},
                children: [{ type: "text", value: "Our Vision" }],
              },
            ],
          },
        },
      ),
    ).toEqual({ body: "<h2>Our Vision</h2>" });
  });

  it("edits the blocks that draw what the API lists through their forms alone", () => {
    const { events, sermons } = useSiteAdapters();
    expect(events.write).toBeUndefined();
    expect(sermons.write).toBeUndefined();
  });

  it("draws a header as its title, over the line about the page where it has one", async () => {
    expect(await answer("header", { title: "About Us" })).toEqual({
      title: "About Us",
      description: undefined,
    });
    expect(
      await answer("header", { title: "About Us", description: "A canvas." }),
    ).toEqual({ title: "About Us", description: "A canvas." });
  });

  it("draws rich text as its tree, every heading with an id", async () => {
    expect(
      await answer("prose", { body: "<h2>Our Vision</h2><p>Read on.</p>" }),
    ).toMatchObject({
      tree: {
        type: "root",
        children: [
          { tagName: "h2", properties: { id: "our-vision" } },
          { tagName: "p" },
        ],
      },
    });
  });

  it("lists the events of the days from today at the church, each when it is held, the earliest first", async () => {
    // A Sunday noon in Chico.
    vi.useFakeTimers({ now: new Date("2026-01-04T20:00:00Z") });
    const fetch = vi.fn(async () => [
      { slug: "worship", title: "Worship", day: "sunday", start: "10:30" },
      { slug: "school", title: "Sunday School", day: "sunday", start: "09:00" },
      { slug: "prayer", title: "Prayer", day: "wednesday", start: "18:30" },
      { slug: "potluck", title: "Potluck", date: "2026-01-20", start: "12:30" },
    ]);
    vi.stubGlobal("$fetch", fetch);
    const list = await answer("events", {
      heading: "This week",
      days: 7,
      action: { label: "All events", to: "/events" },
    });
    expect(fetch).toHaveBeenCalledWith("/api/web/events", {
      query: { from: "2026-01-04" },
    });
    // Each at the instant it starts: the church is eight hours behind UTC.
    expect(list).toEqual({
      heading: "This week",
      items: [
        {
          key: "school#2026-01-04T09:00:00",
          title: "Sunday School",
          time: "2026-01-04T17:00:00Z",
          link: { to: "/events/school" },
        },
        {
          key: "worship#2026-01-04T10:30:00",
          title: "Worship",
          time: "2026-01-04T18:30:00Z",
          link: { to: "/events/worship" },
        },
        {
          key: "prayer#2026-01-07T18:30:00",
          title: "Prayer",
          time: "2026-01-08T02:30:00Z",
          link: { to: "/events/prayer" },
        },
      ],
      action: { label: "All events", to: "/events" },
    });
  });

  it("offers the church's calendar: the events dataset, named by a block and never read as a page is built", async () => {
    const { calendar } = useSiteAdapters();
    expect(calendar.schema.parse({ dataset: "events" })).toEqual({
      dataset: "events",
    });
    expect(calendar.schema.safeParse({ dataset: "sermons" }).success).toBe(
      false,
    );
    expect(await answer("calendar", { dataset: "events" })).toEqual({
      dataset: "events",
    });
  });

  it("offers the sermons as a timeline, a month to a group: the sermons dataset, named by a block and never read as a page is built", async () => {
    const { timeline } = useSiteAdapters();
    expect(timeline.draw).toEqual({ group: "month" });
    expect(timeline.schema.parse({ dataset: "sermons" })).toEqual({
      dataset: "sermons",
    });
    expect(timeline.schema.safeParse({ dataset: "events" }).success).toBe(
      false,
    );
    expect(
      await answer("timeline", { dataset: "sermons", heading: "Archive" }),
    ).toEqual({ dataset: "sermons", heading: "Archive" });
  });

  it("shows the latest sermons as cards, each under its picture, its title leading to its recording", async () => {
    const fetch = vi.fn(async () => [
      {
        slug: "the-good-shepherd",
        title: "The Good Shepherd",
        speaker: "Jane Doe",
        video: "dQw4w9WgXcQ",
        date: "2026-10-18",
      },
      { slug: "a-clean-canvas", title: "A Clean Canvas", date: "2026-01-01" },
    ]);
    vi.stubGlobal("$fetch", fetch);
    const cards = await answer("sermons", { heading: "", limit: 2 });
    expect(fetch).toHaveBeenCalledWith("/api/web/sermons", {
      query: { limit: 2 },
    });
    expect(cards).toEqual({
      heading: undefined,
      items: [
        {
          key: "the-good-shepherd",
          eyebrow: "October 18, 2026",
          title: "The Good Shepherd",
          subtitle: "Jane Doe",
          media: {
            src: "https://i.ytimg.com/vi/dQw4w9WgXcQ/hqdefault.jpg",
            alt: "",
          },
          link: { to: "https://www.youtube.com/watch?v=dQw4w9WgXcQ" },
        },
        {
          key: "a-clean-canvas",
          eyebrow: "January 1, 2026",
          title: "A Clean Canvas",
          subtitle: undefined,
          media: undefined,
          link: undefined,
        },
      ],
      action: undefined,
    });
  });
});
