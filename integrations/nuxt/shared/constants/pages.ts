import { KINDS } from "@bbf/schema";
import { defineKind } from "@zoobzio/pages";

/**
 * The kinds of page the site has, as a pages service takes them: what
 * `@bbf/schema` holds a page of each to, with the name the admin lists it
 * by. The admin's page builder offers them, and the site reads a page
 * through the one it is made as.
 */
export const SITE_KINDS = {
  stack: defineKind({
    label: "admin.pages.stack",
    description: "admin.pages.stackDescription",
    schema: KINDS.stack.schema,
    regions: [...KINDS.stack.regions],
  }),
};

/** The kind a new page is made as, unless it names another. */
export const SITE_KIND = "stack";
