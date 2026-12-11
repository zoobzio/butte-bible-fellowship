import { block, publishedPage } from "@zoobzio/schema/wire";
import { z } from "zod";

import { hast } from "./hast";
import { link } from "./link";

/*
 * The blocks a page of the site is made of, and the kinds a page is made
 * as: what the admin offers, what the API holds a page to as it is
 * written, and what the site draws. A block is stored as its type and its
 * payload, what the admin wrote of it; the API answers the payload with
 * what the block's renderer draws, so whoever draws a page asks for
 * nothing else.
 */

/** Any JSON, as the preset names it: what a block's payload is held to there. */
const json = block.shape.payload;

/**
 * Where a link of a block leads, or nowhere: a form sends an empty line
 * for one left out. A plain string, so a form reads a field from it.
 */
const target = z
  .string()
  .regex(
    /^(?:(?:\/|https?:\/\/)\S*)?$/,
    "a link: a path of the site, or a web address",
  )
  .optional();

/* What a renderer draws. */

const action = z
  .object({
    label: z.string().meta({ examples: ["Learn More"] }),
    to: link,
  })
  .meta({ description: "A call to action: what it says, and where it leads." });

const media = z
  .object({
    src: link,
    alt: z.string().meta({
      description: "What the picture shows. Empty for one that says nothing.",
    }),
  })
  .meta({ description: "A picture: where it is kept, and what it shows." });

const item = {
  key: z.string().optional().meta({
    description: "What tells the item from those beside it.",
  }),
  eyebrow: z.string().optional(),
  title: z.string(),
  subtitle: z.string().optional(),
  footer: z.string().optional(),
  link: z.object({ to: link }).optional().meta({
    description: "Where the title leads.",
  }),
};

export const heroProps = z
  .object({
    tagline: z.string(),
    taglineHighlight: z.string().optional(),
    description: z.string().optional(),
    action: action.optional(),
    media: media.optional(),
  })
  .meta({ id: "HeroProps", description: "What the hero renderer draws." });

export const headerProps = z
  .object({
    title: z.string(),
    description: z.string().optional(),
  })
  .meta({ id: "HeaderProps", description: "What the header renderer draws." });

export const proseProps = z
  .object({ tree: hast })
  .meta({ id: "ProseProps", description: "What the prose renderer draws." });

export const listProps = z
  .object({
    heading: z.string().optional(),
    items: z.array(
      z.object({
        ...item,
        time: z
          .string()
          .optional()
          .meta({
            description: "When the entry is, as a date and a time.",
            examples: ["2026-10-18T10:30:00Z"],
          }),
      }),
    ),
    action: action.optional(),
  })
  .meta({ id: "ListProps", description: "What the list renderer draws." });

export const cardsProps = z
  .object({
    heading: z.string().optional(),
    items: z.array(z.object({ ...item, media: media.optional() })),
    action: action.optional(),
  })
  .meta({ id: "CardsProps", description: "What the cards renderer draws." });

/*
 * What the admin writes of a block. Each is plain strings and numbers, so
 * the admin's form of a block is read from it. A word or a link left out
 * may come as an empty string, and is then none.
 */

export const heroBlock = z
  .object({
    tagline: z
      .string()
      .min(1)
      .meta({
        description: "The heading the page opens with.",
        examples: ["Discover God’s"],
      }),
    highlight: z
      .string()
      .optional()
      .meta({
        description: "What the heading ends on, drawn apart as its highlight.",
        examples: ["Love, Grace & Truth"],
      }),
    description: z
      .string()
      .optional()
      .meta({
        description: "The paragraph under the heading.",
        examples: ["Join us on Sunday morning as we open the Bible together."],
      }),
    action: z
      .string()
      .optional()
      .meta({
        description: "What the button under the paragraph says.",
        examples: ["Learn More"],
      }),
    link: target.meta({
      description: "Where the button leads.",
      examples: ["/about-us"],
    }),
    image: target.meta({
      description:
        "The picture beside the words: a path of the site, or a web address.",
      examples: ["/images/church.jpg"],
    }),
  })
  .meta({
    id: "HeroBlock",
    description:
      "A hero: a heading, a paragraph, a button and a picture. The button is drawn when it has both its words and where it leads.",
  });

export const headerBlock = z
  .object({
    title: z
      .string()
      .min(1)
      .meta({
        description: "The title the page opens with.",
        examples: ["About Us"],
      }),
    description: z
      .string()
      .optional()
      .meta({
        description: "What the page says of itself, under its title.",
        examples: [
          "Passing the baton to a new generation of Christ followers.",
        ],
      }),
  })
  .meta({
    id: "HeaderBlock",
    description: "A header: the title of a page, over what it says of itself.",
  });

export const proseBlock = z
  .object({
    body: z.string().meta({
      description: "What is written, as rich text: a document of HTML.",
      examples: ["<h2>Welcome</h2><p>We’re very glad you’ve found us.</p>"],
    }),
  })
  .meta({ id: "ProseBlock", description: "Rich text, as it is written." });

export const eventsBlock = z
  .object({
    heading: z
      .string()
      .optional()
      .meta({
        description: "The heading over the events.",
        examples: ["This Week"],
      }),
    days: z
      .int()
      .min(1)
      .max(31)
      .default(7)
      .meta({
        description: "How many days are listed, from today.",
        examples: [7],
      }),
    action: z
      .string()
      .optional()
      .meta({
        description: "What the link under the events says.",
        examples: ["All Events"],
      }),
    link: target.meta({
      description: "Where the link under the events leads.",
      examples: ["/events"],
    }),
  })
  .meta({
    id: "EventsBlock",
    description:
      "The events held in the days to come, from today in the church's time zone, each on the day it is held.",
  });

export const sermonsBlock = z
  .object({
    heading: z
      .string()
      .optional()
      .meta({
        description: "The heading over the sermons.",
        examples: ["Recent Sermons"],
      }),
    limit: z
      .int()
      .min(1)
      .max(12)
      .default(3)
      .meta({
        description: "How many sermons are shown, the latest first.",
        examples: [3],
      }),
    action: z
      .string()
      .optional()
      .meta({
        description: "What the link under the sermons says.",
        examples: ["More Sermons"],
      }),
    link: target.meta({
      description: "Where the link under the sermons leads.",
      examples: ["/sermons"],
    }),
  })
  .meta({
    id: "SermonsBlock",
    description: "The latest sermons published, each as a card.",
  });

/**
 * The blocks the site has, each under the type a block is stored by: the
 * renderer that draws it, what the admin writes of it, and what the API
 * answers that with. A renderer is one of Foundation's, or one of the
 * site's own, which the layer of the apps holds: `header` is the site's.
 */
export const BLOCKS = {
  hero: { renderer: "hero", payload: heroBlock, props: heroProps },
  header: { renderer: "header", payload: headerBlock, props: headerProps },
  prose: { renderer: "prose", payload: proseBlock, props: proseProps },
  events: { renderer: "list", payload: eventsBlock, props: listProps },
  sermons: { renderer: "cards", payload: sermonsBlock, props: cardsProps },
} as const;

export const BLOCK_TYPES = [
  "hero",
  "header",
  "prose",
  "events",
  "sermons",
] as const;

export const blockType = z.enum(BLOCK_TYPES).meta({
  description: "A block the site has, by the type it is stored under.",
  examples: ["hero"],
});

/**
 * The kinds of page the site has, each under the key a page is stored by:
 * the settings a page of the kind holds, and the parts of it that each
 * hold a list of blocks. A stack is its blocks, one under another.
 */
export const KINDS = {
  stack: { schema: z.object({}), regions: ["main"] },
} as const;

export const PAGE_KINDS = ["stack"] as const;

export const pageKind = z.enum(PAGE_KINDS).meta({
  description: "A kind of page the site has, by the key it is stored under.",
  examples: ["stack"],
});

/* A page as the API holds one to the blocks and the kinds. */

const envelope = {
  id: z.string().min(1),
  draw: z.record(z.string(), json).optional(),
  settings: z
    .object({
      watch: z.boolean().optional(),
      failure: z.enum(["isolate", "throw"]).optional(),
    })
    .optional(),
};

export const siteBlock = z.discriminatedUnion("type", [
  z.object({ ...envelope, type: z.literal("hero"), payload: heroBlock }),
  z.object({ ...envelope, type: z.literal("header"), payload: headerBlock }),
  z.object({ ...envelope, type: z.literal("prose"), payload: proseBlock }),
  z.object({ ...envelope, type: z.literal("events"), payload: eventsBlock }),
  z.object({ ...envelope, type: z.literal("sermons"), payload: sermonsBlock }),
]);

/**
 * What a page of the site is made of, held to what the site can draw: a
 * kind it has, the settings of that kind, and under each part blocks of
 * the types it has, each with a payload its type reads. The preset takes
 * any of the three; the API checks a write against this before it stores
 * it.
 */
export const siteContent = z
  .object({
    kind: pageKind,
    config: z.record(z.string(), z.unknown()),
    regions: z.record(z.string().min(1), z.array(siteBlock)),
  })
  .check((ctx) => {
    const settings = KINDS[ctx.value.kind].schema.safeParse(ctx.value.config);
    if (settings.success) return;
    for (const issue of settings.error.issues) {
      ctx.issues.push({
        code: "custom",
        message: issue.message,
        input: ctx.value.config,
        path: ["config", ...issue.path],
      });
    }
  });

/* A block, answered. */

export const blockQuery = z
  .object({
    type: z
      .string()
      .min(1)
      .meta({
        description: "The type of the block.",
        examples: ["sermons"],
      }),
    // What is written of the block, as its type reads it. The validator is
    // the preset's own, by its name: it refers to itself.
    payload: json,
  })
  .meta({
    id: "BlockQuery",
    description: "A block to answer: its type, and what is written of it.",
  });

export const blockAnswer = z
  .object({
    props: z.unknown().meta({
      description:
        "What the block's renderer draws: the props of the renderer its type is tied to.",
    }),
  })
  .meta({
    id: "BlockAnswer",
    description: "A block, answered with what its renderer draws.",
  });

export const blockEntry = z
  .object({
    status: z.enum(["ready", "failed"]).meta({
      description:
        "Whether the block was answered. One that failed is not drawn, and the rest of the page is.",
    }),
    props: z.unknown().meta({
      description: "What the block's renderer draws. Null for one that failed.",
    }),
    error: z.string().nullable().meta({
      description: "Why the block failed. Null for one that was answered.",
    }),
  })
  .meta({
    id: "BlockEntry",
    description:
      "What the API answered a block of a page with, as a blocks service holds it.",
  });

/**
 * A page that is on the site with every block of it answered: all the
 * site asks for to draw the page.
 */
export const drawnPage = publishedPage
  .extend({
    entries: z.record(z.string(), z.record(z.string(), blockEntry)).meta({
      description:
        "What each block was answered with: under the name of its part of the page, then under its id.",
    }),
  })
  .meta({
    id: "DrawnPage",
    description:
      "A page that is on the site, as the site draws it: what it is made of, and what each of its blocks draws.",
  });
