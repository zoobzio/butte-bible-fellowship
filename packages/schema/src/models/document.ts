import { z } from "zod";

import { connectPage } from "./connect";
import { hast } from "./hast";
import { homePage } from "./home";
import { page } from "./page";

/**
 * A page as a content document: the tree of what is written on it, with
 * the front matter given as its `data.matter`, as a build of Markdown
 * writes a page's.
 */
const documentOf = <Matter extends z.ZodType>(matter: Matter) =>
  hast.extend({
    data: z
      .object({ matter })
      .meta({ description: "What the tree carries beside what is written." }),
    children: hast.shape.children.meta({
      description:
        "What is written on the page, in order, every heading with an id for a table of contents to link to. Empty when nothing is written.",
    }),
  });

export const pageDocument = documentOf(
  page.pick({ title: true, description: true }),
).meta({
  id: "PageDocument",
  description:
    "A page of the site as the site renders it: the tree of what is written on it, under its title and description as its front matter.",
  examples: [
    {
      type: "root",
      data: { matter: { title: "Membership" } },
      children: [
        {
          type: "element",
          tagName: "h2",
          properties: { id: "joining" },
          children: [{ type: "text", value: "Joining" }],
        },
      ],
    },
  ],
});

export const homeDocument = documentOf(homePage).meta({
  id: "HomeDocument",
  description:
    "The home page as the site renders it: the tree of what is written under its hero, with the hero in its front matter.",
});

export const connectDocument = documentOf(connectPage).meta({
  id: "ConnectDocument",
  description:
    "The connect page as the site renders it: the tree of what is written on it, with how to find and reach the church in its front matter.",
});
