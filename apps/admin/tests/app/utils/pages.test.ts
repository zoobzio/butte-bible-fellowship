import { describe, expect, it } from "vitest";

import { pageSearch } from "@bbf/schema";
import {
  ABOUT_ENTRY,
  BRANCHES,
  EVENTS_ENTRY,
  HOME_ENTRY,
  STAFF_ENTRY,
} from "#test/support/pages";
import {
  toBranch,
  toPageFolder,
  toPagePath,
  toPageSearch,
} from "~/utils/pages";

/** Nothing sorted, nothing searched for. */
const PLAIN = {
  sortField: null,
  sortDirection: "asc" as const,
  query: "",
  filters: [],
};

describe("toPagePath", () => {
  it("is the home page's address for the top of the tree, and the slugs of a path, each a step, under it", () => {
    expect(toPagePath([])).toBe("/");
    expect(toPagePath(["about"])).toBe("/about");
    expect(toPagePath(["about", "staff"])).toBe("/about/staff");
  });
});

describe("toPageSearch", () => {
  it("asks for a branch as the site has it when nothing is searched or sorted", () => {
    expect(toPageSearch({ path: ["about"], ...PLAIN })).toEqual({
      path: "/about",
    });
    expect(toPageSearch({ path: [], ...PLAIN })).toEqual({ path: "/" });
  });

  it("carries the free text, a clause for each filter, and the sort", () => {
    const search = toPageSearch({
      path: [],
      sortField: "title",
      sortDirection: "desc",
      query: "staff",
      filters: [
        { key: "title", op: "starts with", value: "our" },
        { key: "status", op: "is", value: "published" },
        { key: "nav", op: "not", value: "true" },
        { key: "updatedAt", op: "on or after", value: "2026-10-01" },
      ],
    });
    expect(search).toEqual({
      path: "/",
      q: "staff",
      filters: [
        { field: "title", operator: "starts with", value: "our" },
        { field: "status", operator: "is", value: "published" },
        { field: "nav", operator: "not", value: true },
        { field: "updatedAt", operator: "on or after", value: "2026-10-01" },
      ],
      sort: { field: "title", direction: "desc" },
    });
    expect(pageSearch.safeParse(search).success).toBe(true);
  });

  it("tells whether a menu lists a page as true or false, and leaves out a filter with no operator", () => {
    expect(
      toPageSearch({
        path: [],
        ...PLAIN,
        filters: [
          { key: "nav", op: "is", value: "false" },
          { key: "title", value: "staff" },
        ],
      }),
    ).toEqual({
      path: "/",
      filters: [{ field: "nav", operator: "is", value: false }],
    });
  });
});

describe("toPageFolder", () => {
  it("is a page that holds others as the tree shows it: by its slug, and named by it, with what its row shows", () => {
    expect(toPageFolder(ABOUT_ENTRY)).toEqual({
      key: "about",
      label: "about",
      count: 1,
      values: ABOUT_ENTRY,
    });
  });
});

describe("toBranch", () => {
  it("takes each page at the address as an item, the home page among the top's, and each that holds others as a folder too", () => {
    expect(toBranch(BRANCHES["/"]!)).toEqual({
      folders: [toPageFolder(ABOUT_ENTRY)],
      files: [HOME_ENTRY, ABOUT_ENTRY, EVENTS_ENTRY],
      since: "4:1",
    });
    expect(toBranch(BRANCHES["/about"]!)).toEqual({
      folders: [],
      files: [STAFF_ENTRY],
      since: "4:1",
    });
  });

  it("names no mark where the branch came with none", () => {
    expect(toBranch({ folders: [], files: [] })).toEqual({
      folders: [],
      files: [],
    });
  });
});
