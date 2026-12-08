import { describe, expect, it } from "vitest";

import { PAGE_SORT_KEYS, pageSearch } from "../../src/input/pages";

describe("pageSearch", () => {
  it("is the branch of the home page, as the site has it, when it names nothing", () => {
    expect(pageSearch.parse({})).toEqual({ path: "/", filters: [] });
  });

  it("names the branch by the address of its page", () => {
    expect(pageSearch.parse({ path: "/about/staff" }).path).toBe(
      "/about/staff",
    );
    expect(pageSearch.safeParse({ path: "" }).success).toBe(false);
  });

  it("filters the columns of a page: its title, slug and kind as text, its status and whether a menu lists it by their values, and the day it was written", () => {
    const filters = [
      { field: "title", operator: "contains", value: "staff" },
      { field: "slug", operator: "starts with", value: "a" },
      { field: "kind", operator: "is", value: "stack" },
      { field: "status", operator: "is", value: "published" },
      { field: "nav", operator: "not", value: false },
      { field: "updatedAt", operator: "on or after", value: "2026-10-01" },
    ];
    expect(pageSearch.parse({ filters }).filters).toEqual(filters);
    expect(
      pageSearch.safeParse({
        filters: [{ field: "status", operator: "is", value: "archived" }],
      }).success,
    ).toBe(false);
    expect(
      pageSearch.safeParse({
        filters: [{ field: "nav", operator: "is", value: "true" }],
      }).success,
    ).toBe(false);
  });

  it("sorts by position, the order of the site, or by a column of the page", () => {
    expect(PAGE_SORT_KEYS).toContain("position");
    for (const field of PAGE_SORT_KEYS) {
      expect(pageSearch.safeParse({ sort: { field } }).success).toBe(true);
    }
    expect(pageSearch.safeParse({ sort: { field: "path" } }).success).toBe(
      false,
    );
  });
});
