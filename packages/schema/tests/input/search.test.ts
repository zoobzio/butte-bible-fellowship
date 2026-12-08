import { describe, expect, it } from "vitest";

import { z } from "zod";

import {
  dayClause,
  matchClause,
  searchBody,
  searchWindow,
  textClause,
} from "../../src/input/search";

const search = searchBody(
  [
    textClause("name", "name"),
    matchClause("role", z.enum(["staff", "member"]), "role"),
    dayClause("updatedAt", "the day a person was last changed"),
  ],
  z.enum(["name", "updatedAt"]),
);

describe("searchBody", () => {
  it("is the list as it stands when it names nothing", () => {
    expect(search.parse({})).toEqual({ filters: [] });
  });

  it("carries the free text trimmed, and the mark as it was handed", () => {
    expect(search.parse({ q: "  jane ", since: "42" })).toEqual({
      q: "jane",
      filters: [],
      since: "42",
    });
  });

  it("takes a clause on any column it has, by the operators of the column's kind", () => {
    const filters = [
      { field: "name", operator: "not contains", value: "smith" },
      { field: "name", operator: "is", value: "missing" },
      { field: "role", operator: "not", value: "member" },
      { field: "updatedAt", operator: "on or after", value: "2026-10-01" },
      { field: "updatedAt", operator: "on or before", value: "2026-10-31" },
    ];
    expect(search.parse({ filters }).filters).toEqual(filters);
  });

  it("refuses a column it has none of, an operator of another kind, and a value the column cannot hold", () => {
    const refused = (clause: object) =>
      search.safeParse({ filters: [clause] }).success;
    expect(refused({ field: "email", operator: "is", value: "a" })).toBe(false);
    expect(refused({ field: "name", operator: "before", value: "a" })).toBe(
      false,
    );
    expect(
      refused({ field: "role", operator: "contains", value: "staff" }),
    ).toBe(false);
    expect(refused({ field: "role", operator: "is", value: "elder" })).toBe(
      false,
    );
    expect(
      refused({ field: "updatedAt", operator: "on", value: "today" }),
    ).toBe(false);
    expect(refused({ field: "name", operator: "contains", value: "" })).toBe(
      false,
    );
  });

  it("takes each operator of a column once", () => {
    const clause = { field: "name", operator: "contains", value: "a" };
    expect(
      search.safeParse({ filters: [clause, { ...clause, value: "b" }] })
        .success,
    ).toBe(false);
  });

  it("sorts by a column it names, ascending unless told otherwise", () => {
    expect(search.parse({ sort: { field: "name" } }).sort).toEqual({
      field: "name",
      direction: "asc",
    });
    expect(
      search.parse({ sort: { field: "updatedAt", direction: "desc" } }).sort,
    ).toEqual({ field: "updatedAt", direction: "desc" });
    expect(search.safeParse({ sort: { field: "role" } }).success).toBe(false);
  });
});

describe("searchWindow", () => {
  const paged = search.extend(searchWindow);

  it("is the first page of twenty-five when it names none", () => {
    expect(paged.parse({})).toEqual({ filters: [], page: 1, size: 25 });
  });

  it("takes numbers, as a body carries them, and no text", () => {
    expect(paged.parse({ page: 3, size: 10 })).toMatchObject({
      page: 3,
      size: 10,
    });
    expect(paged.safeParse({ page: "3" }).success).toBe(false);
    expect(paged.safeParse({ page: 0 }).success).toBe(false);
    expect(paged.safeParse({ size: 101 }).success).toBe(false);
  });
});
