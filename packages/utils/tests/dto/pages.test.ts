import { pageEntry } from "@bbf/schema";
import { describe, expect, it } from "vitest";

import { toPageEntry } from "../../src/dto/pages";

const ROW = {
  id: "0b1f4c4e-6f0a-4d0e-9a57-3f0c1c2d4e5f",
  parent_id: "7c9e6679-7425-40de-944b-e07fc1f90ae7",
  slug: "staff",
  position: 1,
  path: "/about/staff",
  title: "Staff",
  description: "Who serves the church.",
  nav: true,
  status: "published",
  kind: "stack",
  count: 0,
  created_at: new Date("2026-10-17T18:00:00.000Z"),
  updated_at: new Date("2026-10-18T09:30:00.000Z"),
};

describe("toPageEntry", () => {
  it("is a page as the admin lists it: every column, its dates as text", () => {
    const entry = toPageEntry(ROW);
    expect(entry).toEqual({
      id: ROW.id,
      parentId: ROW.parent_id,
      slug: "staff",
      position: 1,
      path: "/about/staff",
      title: "Staff",
      description: "Who serves the church.",
      nav: true,
      status: "published",
      kind: "stack",
      count: 0,
      createdAt: "2026-10-17T18:00:00.000Z",
      updatedAt: "2026-10-18T09:30:00.000Z",
    });
    expect(pageEntry.parse(entry)).toEqual(entry);
  });

  it("keeps a home page under none, and a page with no description", () => {
    const entry = toPageEntry({ ...ROW, parent_id: null, description: null });
    expect(entry.parentId).toBeNull();
    expect(entry.description).toBeNull();
  });
});
