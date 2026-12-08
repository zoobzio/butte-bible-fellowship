import { z } from "zod";

import { pageStatus } from "../models/pages";
import { dayClause, matchClause, searchBody, textClause } from "./search";

export const PAGE_SORT_KEYS = [
  "position",
  "title",
  "slug",
  "status",
  "kind",
  "createdAt",
  "updatedAt",
] as const;

export const pageSort = z.enum(PAGE_SORT_KEYS).meta({
  description:
    "A column of the pages the admin may sort a branch by. Position is where each stands among those beside it: the order of the site.",
  examples: ["title"],
});

export const pageSearch = searchBody(
  [
    textClause("title", "title"),
    textClause("slug", "slug"),
    textClause("kind", "kind"),
    matchClause("status", pageStatus, "status"),
    matchClause(
      "nav",
      z.boolean(),
      "choice of whether a menu of the site lists the page",
    ),
    dayClause("updatedAt", "the day the page was last written"),
  ],
  pageSort,
)
  .extend({
    path: z
      .string()
      .min(1)
      .default("/")
      .meta({
        description:
          "The address of the page whose branch is read: the pages under it. A slash at its end is not part of it. Left out, the home page.",
        examples: ["/about"],
      }),
    q: z
      .string()
      .trim()
      .optional()
      .meta({
        description:
          "Free text the pages are searched for, in their title, slug, address and description, without regard to case. A branch then lists the pages it finds and those that hold one it finds, however deep. Left out or empty, every page.",
        examples: ["staff"],
      }),
  })
  .meta({
    id: "PageSearch",
    description:
      "The search of one branch of the site's pages: the page whose branch it is, by its address, and the free text, the filters, the order and the mark of any search.",
  });
