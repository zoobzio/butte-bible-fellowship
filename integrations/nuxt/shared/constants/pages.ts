import { defineKind } from "@zoobzio/pages";
import { z } from "zod";

/** Blocks, one under another. */
const stack = defineKind({
  label: "admin.pages.stack",
  description: "admin.pages.stackDescription",
  schema: z.object({}),
  regions: ["main"],
});

/** The kinds of page the site has, by the `kind` a page names one with. */
export const SITE_KINDS = { stack };

/** The kind a new page is made as, unless it names another. */
export const SITE_KIND = "stack";

declare module "@zoobzio/pages" {
  interface Kinds {
    stack: typeof stack;
  }
}
