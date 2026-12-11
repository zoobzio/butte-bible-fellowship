import { describe, expect, it } from "vitest";

import {
  BLOCK_TYPES,
  BLOCKS,
  blockAnswer,
  blockEntry,
  blockQuery,
  blockType,
  cardsProps,
  drawnPage,
  eventsBlock,
  headerBlock,
  headerProps,
  heroBlock,
  heroProps,
  KINDS,
  listProps,
  PAGE_KINDS,
  pageKind,
  proseBlock,
  proseProps,
  sermonsBlock,
  siteBlock,
  siteContent,
} from "../../src/models/blocks";

const HERO = {
  tagline: "Discover God’s",
  highlight: "Love, Grace & Truth",
  description: "Join us on Sunday morning as we open the Bible together.",
  action: "Learn More",
  link: "/about-us",
  image: "/images/church.jpg",
};

const HEADER = {
  title: "About Us",
  description: "A clean canvas.",
};

const PROSE = {
  body: "<h2>Welcome</h2><p>We’re very glad you’ve found us.</p>",
};

const EVENTS = {
  heading: "Happening this week",
  days: 7,
  action: "All events",
  link: "/events",
};

const SERMONS = {
  heading: "Recent sermons",
  limit: 3,
  action: "See more sermons",
  link: "/sermons",
};

/** The home page, as its blocks are stored. */
const STACK = {
  kind: "stack",
  config: {},
  regions: {
    main: [
      { id: "hero", type: "hero", payload: HERO },
      { id: "welcome", type: "prose", payload: PROSE },
      { id: "week", type: "events", payload: EVENTS },
      { id: "sermons", type: "sermons", payload: SERMONS },
    ],
  },
};

describe("heroBlock", () => {
  it("is a heading, its highlight, a paragraph, a button and a picture", () => {
    expect(heroBlock.parse(HERO)).toEqual(HERO);
  });

  it("needs only its heading, and is no hero without one", () => {
    expect(heroBlock.parse({ tagline: "Welcome" })).toEqual({
      tagline: "Welcome",
    });
    expect(heroBlock.safeParse({}).success).toBe(false);
    expect(heroBlock.safeParse({ ...HERO, tagline: "" }).success).toBe(false);
    const { tagline: _, ...headless } = HERO;
    expect(heroBlock.safeParse(headless).success).toBe(false);
  });

  it("takes a path of the site, a web address or an empty line as where its button leads", () => {
    for (const link of [
      "/about-us",
      "/",
      "https://example.com/visit",
      "http://example.com",
      "",
    ]) {
      expect(heroBlock.parse({ ...HERO, link }), link).toEqual({
        ...HERO,
        link,
      });
    }
  });

  it("refuses a link that is other text", () => {
    for (const link of [
      "about-us",
      "example.com",
      "mailto:office@example.com",
      "/about us",
      " ",
    ]) {
      expect(heroBlock.safeParse({ ...HERO, link }).success, link).toBe(false);
    }
  });

  it("holds its picture to a link as well, kept on the site or elsewhere", () => {
    for (const image of [
      "/images/church.jpg",
      "https://cdn.example.com/1.jpg",
      "",
    ]) {
      expect(heroBlock.safeParse({ ...HERO, image }).success, image).toBe(true);
    }
    expect(heroBlock.safeParse({ ...HERO, image: "church.jpg" }).success).toBe(
      false,
    );
  });

  it("takes a word left out as an empty string, as a form sends one", () => {
    const empty = {
      tagline: "Welcome",
      highlight: "",
      description: "",
      action: "",
      link: "",
      image: "",
    };
    expect(heroBlock.parse(empty)).toEqual(empty);
  });
});

describe("headerBlock", () => {
  it("is the title of a page, and what the page says of itself", () => {
    expect(headerBlock.parse(HEADER)).toEqual(HEADER);
    expect(headerBlock.parse({ title: "About Us" })).toEqual({
      title: "About Us",
    });
  });

  it("takes a line left out as an empty string, as a form sends one", () => {
    const empty = { title: "About Us", description: "" };
    expect(headerBlock.parse(empty)).toEqual(empty);
  });

  it("is no header without a title", () => {
    expect(headerBlock.safeParse({}).success).toBe(false);
    expect(headerBlock.safeParse({ title: "" }).success).toBe(false);
  });
});

describe("proseBlock", () => {
  it("is what is written, as a document of HTML", () => {
    expect(proseBlock.parse(PROSE)).toEqual(PROSE);
    expect(proseBlock.parse({ body: "" })).toEqual({ body: "" });
  });

  it("is not prose without a body, nor with a tree for one", () => {
    expect(proseBlock.safeParse({}).success).toBe(false);
    expect(
      proseBlock.safeParse({ body: { type: "root", children: [] } }).success,
    ).toBe(false);
  });
});

describe("eventsBlock", () => {
  it("is a heading, how many days it lists, and a link under them", () => {
    expect(eventsBlock.parse(EVENTS)).toEqual(EVENTS);
  });

  it("lists a week where its days are left out", () => {
    expect(eventsBlock.parse({})).toEqual({ days: 7 });
  });

  it("lists from a day to a month of days, in whole days", () => {
    expect(eventsBlock.parse({ days: 1 })).toEqual({ days: 1 });
    expect(eventsBlock.parse({ days: 31 })).toEqual({ days: 31 });
    for (const days of [0, 32, 1.5, "7"]) {
      expect(eventsBlock.safeParse({ days }).success, String(days)).toBe(false);
    }
  });

  it("holds its link to a path of the site, a web address or an empty line", () => {
    for (const link of ["/events", "https://example.com/events", ""]) {
      expect(eventsBlock.safeParse({ link }).success, link).toBe(true);
    }
    expect(eventsBlock.safeParse({ link: "events" }).success).toBe(false);
  });
});

describe("sermonsBlock", () => {
  it("is a heading, how many sermons it shows, and a link under them", () => {
    expect(sermonsBlock.parse(SERMONS)).toEqual(SERMONS);
  });

  it("shows three where its limit is left out", () => {
    expect(sermonsBlock.parse({})).toEqual({ limit: 3 });
  });

  it("shows from one sermon to twelve, and no part of one", () => {
    expect(sermonsBlock.parse({ limit: 1 })).toEqual({ limit: 1 });
    expect(sermonsBlock.parse({ limit: 12 })).toEqual({ limit: 12 });
    for (const limit of [0, 13, 2.5, "3"]) {
      expect(sermonsBlock.safeParse({ limit }).success, String(limit)).toBe(
        false,
      );
    }
  });

  it("holds its link to a path of the site, a web address or an empty line", () => {
    for (const link of ["/sermons", "https://youtube.com/@church", ""]) {
      expect(sermonsBlock.safeParse({ link }).success, link).toBe(true);
    }
    expect(sermonsBlock.safeParse({ link: "sermons" }).success).toBe(false);
  });
});

describe("heroProps", () => {
  it("is what the hero draws: a heading, and what of the rest it has", () => {
    const drawn = {
      tagline: "Discover God’s",
      taglineHighlight: "Love, Grace & Truth",
      description: "Join us.",
      action: { label: "Learn More", to: "/about-us" },
      media: { src: "/images/church.jpg", alt: "" },
    };
    expect(heroProps.parse(drawn)).toEqual(drawn);
    expect(heroProps.parse({ tagline: "Welcome" })).toEqual({
      tagline: "Welcome",
    });
  });

  it("holds an action to both its words and where it leads, which is somewhere", () => {
    const drawn = { tagline: "Welcome" };
    expect(
      heroProps.safeParse({ ...drawn, action: { label: "Learn More" } })
        .success,
    ).toBe(false);
    expect(
      heroProps.safeParse({ ...drawn, action: { to: "/about-us" } }).success,
    ).toBe(false);
    expect(
      heroProps.safeParse({ ...drawn, action: { label: "Learn More", to: "" } })
        .success,
    ).toBe(false);
  });

  it("holds a picture to where it is kept and what it shows", () => {
    expect(
      heroProps.safeParse({
        tagline: "Welcome",
        media: { src: "/images/church.jpg" },
      }).success,
    ).toBe(false);
    expect(
      heroProps.safeParse({
        tagline: "Welcome",
        media: { src: "church.jpg", alt: "" },
      }).success,
    ).toBe(false);
  });
});

describe("headerProps", () => {
  it("is what the header draws: a title, and the line under it where it has one", () => {
    expect(headerProps.parse(HEADER)).toEqual(HEADER);
    expect(headerProps.parse({ title: "About Us" })).toEqual({
      title: "About Us",
    });
    expect(
      headerProps.safeParse({ description: "A clean canvas." }).success,
    ).toBe(false);
  });
});

describe("proseProps", () => {
  it("is the tree of what was written", () => {
    const drawn = {
      tree: {
        type: "root",
        children: [
          {
            type: "element",
            tagName: "h2",
            properties: { id: "welcome" },
            children: [{ type: "text", value: "Welcome" }],
          },
        ],
      },
    };
    expect(proseProps.parse(drawn)).toEqual(drawn);
    expect(proseProps.safeParse({ tree: "<h2>Welcome</h2>" }).success).toBe(
      false,
    );
    expect(proseProps.safeParse({}).success).toBe(false);
  });
});

describe("listProps", () => {
  it("is a heading, its entries each with a time, and an action", () => {
    const drawn = {
      heading: "Happening this week",
      items: [
        {
          key: "2026-10-18:/events/worship-service",
          title: "Worship Service",
          time: "2026-10-18T10:30:00Z",
          link: { to: "/events/worship-service" },
        },
      ],
      action: { label: "All events", to: "/events" },
    };
    expect(listProps.parse(drawn)).toEqual(drawn);
  });

  it("stands with no entries, and not without a list of them", () => {
    expect(listProps.parse({ items: [] })).toEqual({ items: [] });
    expect(listProps.safeParse({}).success).toBe(false);
    expect(listProps.safeParse({ items: [{}] }).success).toBe(false);
  });

  it("draws no picture of an entry", () => {
    expect(
      listProps.parse({
        items: [
          { title: "Worship Service", media: { src: "/a.jpg", alt: "" } },
        ],
      }),
    ).toEqual({ items: [{ title: "Worship Service" }] });
  });
});

describe("cardsProps", () => {
  it("is a heading, its cards each under a picture, and an action", () => {
    const drawn = {
      heading: "Recent sermons",
      items: [
        {
          key: "the-good-shepherd",
          eyebrow: "October 18, 2026",
          title: "The Good Shepherd",
          subtitle: "Jane Doe",
          footer: "John 10",
          media: { src: "https://i.ytimg.com/vi/abc/hqdefault.jpg", alt: "" },
          link: { to: "https://www.youtube.com/watch?v=abc" },
        },
      ],
      action: { label: "See more sermons", to: "/sermons" },
    };
    expect(cardsProps.parse(drawn)).toEqual(drawn);
    expect(cardsProps.parse({ items: [] })).toEqual({ items: [] });
  });

  it("holds a card to a title, and its link to somewhere", () => {
    expect(cardsProps.safeParse({ items: [{ key: "a" }] }).success).toBe(false);
    expect(
      cardsProps.safeParse({ items: [{ title: "A", link: { to: "abc" } }] })
        .success,
    ).toBe(false);
  });

  it("keeps no time of a card", () => {
    expect(
      cardsProps.parse({
        items: [{ title: "A", time: "2026-10-18T10:30:00Z" }],
      }),
    ).toEqual({ items: [{ title: "A" }] });
  });
});

describe("BLOCKS", () => {
  it("names a renderer, a payload and props for each type of block", () => {
    expect(Object.keys(BLOCKS)).toEqual([...BLOCK_TYPES]);
    for (const type of BLOCK_TYPES) {
      expect(BLOCKS[type].renderer, type).toEqual(expect.any(String));
      expect(BLOCKS[type].payload.safeParse, type).toBeTypeOf("function");
      expect(BLOCKS[type].props.safeParse, type).toBeTypeOf("function");
    }
  });

  it("ties the hero, the header and the prose to renderers of their own, the events to the list and the sermons to the cards", () => {
    expect(BLOCK_TYPES.map((type) => [type, BLOCKS[type].renderer])).toEqual([
      ["hero", "hero"],
      ["header", "header"],
      ["prose", "prose"],
      ["events", "list"],
      ["sermons", "cards"],
    ]);
  });

  it("reads each block by its payload, and answers it with its renderer's props", () => {
    expect(BLOCKS.hero).toMatchObject({ payload: heroBlock, props: heroProps });
    expect(BLOCKS.header).toMatchObject({
      payload: headerBlock,
      props: headerProps,
    });
    expect(BLOCKS.prose).toMatchObject({
      payload: proseBlock,
      props: proseProps,
    });
    expect(BLOCKS.events).toMatchObject({
      payload: eventsBlock,
      props: listProps,
    });
    expect(BLOCKS.sermons).toMatchObject({
      payload: sermonsBlock,
      props: cardsProps,
    });
  });
});

describe("blockType", () => {
  it("is a block the site has, and nothing else", () => {
    expect(blockType.options).toEqual([
      "hero",
      "header",
      "prose",
      "events",
      "sermons",
    ]);
    expect(blockType.safeParse("gallery").success).toBe(false);
  });
});

describe("pageKind", () => {
  it("is a kind of page the site has: a stack, and nothing else", () => {
    expect(pageKind.options).toEqual(["stack"]);
    expect(Object.keys(KINDS)).toEqual([...PAGE_KINDS]);
    expect(pageKind.safeParse("columns").success).toBe(false);
  });

  it("gives a stack one part, with no settings of its own", () => {
    expect(KINDS.stack.regions).toEqual(["main"]);
    expect(KINDS.stack.schema.parse({})).toEqual({});
  });
});

describe("siteBlock", () => {
  it("is a block of a type the site has, with a payload its type reads", () => {
    for (const block of STACK.regions.main) {
      expect(siteBlock.parse(block), block.id).toEqual(block);
    }
  });

  it("fills in what a payload leaves to its default", () => {
    expect(
      siteBlock.parse({ id: "week", type: "events", payload: {} }),
    ).toEqual({ id: "week", type: "events", payload: { days: 7 } });
    expect(
      siteBlock.parse({ id: "latest", type: "sermons", payload: {} }),
    ).toEqual({ id: "latest", type: "sermons", payload: { limit: 3 } });
  });

  it("carries the block's own settings of its renderer, and how it is treated", () => {
    const block = {
      id: "latest",
      type: "sermons",
      payload: SERMONS,
      draw: { columns: 3 },
      settings: { watch: true, failure: "isolate" },
    };
    expect(siteBlock.parse(block)).toEqual(block);
    expect(
      siteBlock.safeParse({ ...block, settings: { failure: "ignore" } })
        .success,
    ).toBe(false);
  });

  it("needs an id that names it", () => {
    expect(siteBlock.safeParse({ type: "prose", payload: PROSE }).success).toBe(
      false,
    );
    expect(
      siteBlock.safeParse({ id: "", type: "prose", payload: PROSE }).success,
    ).toBe(false);
  });

  it("refuses a type the site has no block of", () => {
    expect(
      siteBlock.safeParse({ id: "a", type: "gallery", payload: {} }).success,
    ).toBe(false);
    expect(siteBlock.safeParse({ id: "a", payload: HERO }).success).toBe(false);
  });

  it("refuses a payload its type does not read", () => {
    expect(
      siteBlock.safeParse({ id: "a", type: "hero", payload: PROSE }).success,
    ).toBe(false);
    expect(
      siteBlock.safeParse({ id: "a", type: "prose", payload: HERO }).success,
    ).toBe(false);
    expect(
      siteBlock.safeParse({ id: "a", type: "events", payload: { days: 0 } })
        .success,
    ).toBe(false);
    expect(
      siteBlock.safeParse({
        id: "a",
        type: "sermons",
        payload: { link: "sermons" },
      }).success,
    ).toBe(false);
    expect(siteBlock.safeParse({ id: "a", type: "hero" }).success).toBe(false);
  });
});

describe("siteContent", () => {
  it("is a stack of blocks the site has, one under another", () => {
    expect(siteContent.parse(STACK)).toEqual(STACK);
  });

  it("stands with nothing on it yet", () => {
    const bare = { kind: "stack", config: {}, regions: {} };
    expect(siteContent.parse(bare)).toEqual(bare);
    const empty = { kind: "stack", config: {}, regions: { main: [] } };
    expect(siteContent.parse(empty)).toEqual(empty);
  });

  it("is not a page's without its kind, its settings and its parts", () => {
    const { kind: _, ...kindless } = STACK;
    expect(siteContent.safeParse(kindless).success).toBe(false);
    const { config: __, ...unset } = STACK;
    expect(siteContent.safeParse(unset).success).toBe(false);
    const { regions: ___, ...empty } = STACK;
    expect(siteContent.safeParse(empty).success).toBe(false);
  });

  it("refuses a kind of page the site has none of", () => {
    const refused = siteContent.safeParse({ ...STACK, kind: "columns" });
    expect(refused.success).toBe(false);
    expect(refused.error?.issues.map((issue) => issue.path)).toEqual([
      ["kind"],
    ]);
  });

  it("refuses a block of a type the site has none of, and says where it is", () => {
    const refused = siteContent.safeParse({
      ...STACK,
      regions: {
        main: [
          STACK.regions.main[0],
          { id: "photos", type: "gallery", payload: {} },
        ],
      },
    });
    expect(refused.success).toBe(false);
    expect(refused.error?.issues.map((issue) => issue.path)).toEqual([
      ["regions", "main", 1, "type"],
    ]);
  });

  it("refuses a block whose payload its type does not read, and says what of it", () => {
    const refused = siteContent.safeParse({
      ...STACK,
      regions: {
        main: [{ id: "hero", type: "hero", payload: { link: "/about-us" } }],
      },
    });
    expect(refused.success).toBe(false);
    expect(refused.error?.issues.map((issue) => issue.path)).toEqual([
      ["regions", "main", 0, "payload", "tagline"],
    ]);
  });

  it("refuses a part with no name, and one that is not a list of blocks", () => {
    expect(
      siteContent.safeParse({ ...STACK, regions: { "": [] } }).success,
    ).toBe(false);
    expect(
      siteContent.safeParse({
        ...STACK,
        regions: { main: STACK.regions.main[0] },
      }).success,
    ).toBe(false);
  });
});

describe("blockQuery", () => {
  it("is a block to answer: its type, and what is written of it", () => {
    const query = { type: "sermons", payload: SERMONS };
    expect(blockQuery.parse(query)).toEqual(query);
  });

  it("takes any type and any JSON, which whoever answers it holds to the block", () => {
    const query = { type: "gallery", payload: [1, "two", null, { three: 3 }] };
    expect(blockQuery.parse(query)).toEqual(query);
  });

  it("is no query without a type", () => {
    expect(blockQuery.safeParse({ payload: {} }).success).toBe(false);
    expect(blockQuery.safeParse({ type: "", payload: {} }).success).toBe(false);
  });
});

describe("blockAnswer", () => {
  it("is what the block's renderer draws", () => {
    const answer = { props: { items: [] } };
    expect(blockAnswer.parse(answer)).toEqual(answer);
  });
});

describe("blockEntry", () => {
  it("is a block that was answered, with what its renderer draws", () => {
    const entry = {
      status: "ready",
      props: { tagline: "Welcome" },
      error: null,
    };
    expect(blockEntry.parse(entry)).toEqual(entry);
  });

  it("is a block that failed, with why", () => {
    const entry = { status: "failed", props: null, error: "No such block." };
    expect(blockEntry.parse(entry)).toEqual(entry);
  });

  it("is held to a status the blocks service has, and to an error or null", () => {
    expect(
      blockEntry.safeParse({ status: "pending", props: null, error: null })
        .success,
    ).toBe(false);
    expect(blockEntry.safeParse({ status: "ready", props: {} }).success).toBe(
      false,
    );
    expect(blockEntry.safeParse({ props: {}, error: null }).success).toBe(
      false,
    );
  });
});

describe("drawnPage", () => {
  const PAGE = {
    id: "0b1f4c4e-6f0a-4d0e-9a57-3f0c1c2d4e5f",
    parentId: null,
    slug: "",
    position: 0,
    path: "/",
    title: "Butte Bible Fellowship – The Church on Pillsbury Road",
    description: "A non-denominational local church in Chico, California.",
    nav: true,
    ...STACK,
    updatedAt: "2026-10-18T09:30:00.000Z",
  };

  const ENTRIES = {
    main: {
      hero: {
        status: "ready",
        props: { tagline: "Discover God’s" },
        error: null,
      },
      welcome: {
        status: "ready",
        props: { tree: { type: "root", children: [] } },
        error: null,
      },
      week: { status: "ready", props: { items: [] }, error: null },
      sermons: { status: "failed", props: null, error: "No sermons." },
    },
  };

  it("is a page that is on the site, with what each of its blocks was answered with", () => {
    const drawn = { ...PAGE, entries: ENTRIES };
    expect(drawnPage.parse(drawn)).toEqual(drawn);
  });

  it("stands with no blocks, and none answered", () => {
    const bare = { ...PAGE, regions: {}, entries: {} };
    expect(drawnPage.parse(bare)).toEqual(bare);
  });

  it("is not drawn without its entries", () => {
    expect(drawnPage.safeParse(PAGE).success).toBe(false);
  });

  it("holds each entry to a block that was answered or failed", () => {
    expect(
      drawnPage.safeParse({
        ...PAGE,
        entries: { main: { hero: { props: { tagline: "Welcome" } } } },
      }).success,
    ).toBe(false);
    expect(
      drawnPage.safeParse({ ...PAGE, entries: { main: [ENTRIES.main.hero] } })
        .success,
    ).toBe(false);
  });

  it("is not a page without what a published page has", () => {
    const { title: _, ...untitled } = PAGE;
    expect(drawnPage.safeParse({ ...untitled, entries: ENTRIES }).success).toBe(
      false,
    );
    expect(
      drawnPage.safeParse({ ...PAGE, id: "1", entries: ENTRIES }).success,
    ).toBe(false);
  });
});
