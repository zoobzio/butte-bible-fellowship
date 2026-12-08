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
  toTop,
} from "~/utils/pages";

/** Nothing sorted, nothing searched for. */
const PLAIN = {
  sortField: null,
  sortDirection: "asc" as const,
  query: "",
  filters: [],
};

describe("toPagePath", () => {
  it("is the home page's address for its key, and the slugs after it for a page under it", () => {
    expect(toPagePath(["/"])).toBe("/");
    expect(toPagePath(["/", "about"])).toBe("/about");
    expect(toPagePath(["/", "about", "staff"])).toBe("/about/staff");
  });

  it("is nothing for the top of the tree, or a path that starts elsewhere", () => {
    expect(toPagePath([])).toBeUndefined();
    expect(toPagePath(["about"])).toBeUndefined();
  });
});

describe("toPageSearch", () => {
  it("asks for a branch as the site has it when nothing is searched or sorted", () => {
    expect(toPageSearch({ path: ["/", "about"], ...PLAIN })).toEqual({
      path: "/about",
    });
  });

  it("is nothing for the top of the tree, which is no page", () => {
    expect(toPageSearch({ path: [], ...PLAIN })).toBeUndefined();
  });

  it("carries the free text, a clause for each filter, and the sort", () => {
    const search = toPageSearch({
      path: ["/"],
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
        path: ["/"],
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
  it("is a page that holds others as the tree shows it: by its slug, named by its title, with what its row shows", () => {
    expect(toPageFolder(ABOUT_ENTRY)).toEqual({
      key: "about",
      label: "About Us",
      count: 1,
      values: ABOUT_ENTRY,
    });
  });

  it("goes by the home page's own key for the home page, which has no slug", () => {
    expect(toPageFolder(HOME_ENTRY)).toMatchObject({ key: "/", label: "Home" });
  });
});

describe("toBranch", () => {
  it("lists the pages that hold others as folders and the rest as files, with the mark the branch was read at", () => {
    expect(toBranch(BRANCHES["/"]!)).toEqual({
      folders: [toPageFolder(ABOUT_ENTRY)],
      files: [EVENTS_ENTRY],
      since: "4:1",
    });
    expect(toBranch(BRANCHES["/about"]!)).toEqual({
      folders: [],
      files: [STAFF_ENTRY],
      since: "4:1",
    });
  });

  it("names no mark where the branch came with none", () => {
    expect(toBranch({ page: ABOUT_ENTRY, pages: [] })).toEqual({
      folders: [],
      files: [],
    });
  });
});

describe("toTop", () => {
  it("is the home page alone, a folder whatever it holds", () => {
    expect(toTop(BRANCHES["/"]!)).toEqual({
      folders: [toPageFolder(HOME_ENTRY)],
      files: [],
      since: "4:1",
    });
    expect(
      toTop({ page: { ...HOME_ENTRY, count: 0 }, pages: [] }).folders,
    ).toHaveLength(1);
  });
});
