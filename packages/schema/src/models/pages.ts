import { z } from "zod";

import { mark } from "./listing";

/*
 * The pages of the site as the admin lists them: a tree, read a branch at
 * a time. The pages themselves, what each is made of and every write of
 * one, are the preset's, under `/pages`; this is the reading of them the
 * admin's list shows, searched, filtered and sorted.
 */

/** A page's id: a UUID the database makes. */
export const pageId = z.uuid().meta({
  description: "What names the page: a UUID the database makes.",
  examples: ["0b1f4c4e-6f0a-4d0e-9a57-3f0c1c2d4e5f"],
});

export const PAGE_STATUSES = ["draft", "published"] as const;

export const pageStatus = z.enum(PAGE_STATUSES).meta({
  description:
    "Whether the page is written still, or let onto the site. A page is on the site when it and every page above it are published.",
  examples: ["published"],
});

export const pageEntry = z
  .object({
    id: pageId,
    parentId: pageId.nullable().meta({
      description: "The page it is under. Null for the home page alone.",
    }),
    slug: z.string().meta({
      description:
        "Its own step of its address, among the pages beside it. Empty for the home page alone.",
      examples: ["staff"],
    }),
    position: z
      .int()
      .min(0)
      .meta({
        description: "Where it stands among the pages beside it, from zero.",
        examples: [0],
      }),
    path: z.string().meta({
      description: "Its address: the slugs from the home page down to it.",
      examples: ["/about/staff"],
    }),
    title: z.string().meta({ examples: ["Staff"] }),
    description: z.string().nullable().meta({
      description: "What the page is about, in a sentence. Null for none.",
    }),
    nav: z.boolean().meta({
      description: "Whether a menu of the site lists the page.",
    }),
    status: pageStatus,
    kind: z.string().meta({
      description:
        "The variant it is made as, by the key the site has it under.",
      examples: ["stack"],
    }),
    count: z
      .int()
      .min(0)
      .meta({
        description:
          "How many pages are under it that the search lists: those it holds itself, what those hold not counted. Without a search, every page it holds. A page with some is a folder of them.",
        examples: [3],
      }),
    createdAt: z.iso.datetime().meta({
      description: "When the page was made.",
      examples: ["2026-10-17T18:00:00.000Z"],
    }),
    updatedAt: z.iso.datetime().meta({
      description:
        "When the page was last written: what it is known by, what it is made of, where it stands, or whether it is published.",
      examples: ["2026-10-17T18:00:00.000Z"],
    }),
  })
  .meta({
    id: "PageEntry",
    description:
      "A page of the site, as the admin lists it: what it is known by and where it stands, and how many pages are under it. What it is made of is read with the page, by its id.",
  });

export const pageBranch = z
  .object({
    folders: z.array(pageEntry).meta({
      description:
        "The pages at the path that hold pages the search lists, each a folder of the pages under it: opened, it is the branch at its own address. In the order asked for.",
    }),
    files: z.array(pageEntry).meta({
      description:
        "The pages at the path that the search finds, in the order asked for: those under the page there, and at the home page's address, the home page itself, first. A page that holds others is among the folders too.",
    }),
    since: mark,
  })
  .meta({
    id: "PageBranch",
    description:
      "One branch of the tree of the site's pages, as an address reads: every page is an item at the address it is under, and a page that holds others is a folder there too, of the pages under it. The home page is an item at the top, where the pages under it are.",
  });
