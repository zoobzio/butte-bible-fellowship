import { describe, expect, it } from "vitest";

import { pageBranch, pageEntry, pageStatus } from "../../src/models/pages";

const ENTRY = {
  id: "0b1f4c4e-6f0a-4d0e-9a57-3f0c1c2d4e5f",
  parentId: null,
  slug: "",
  position: 0,
  path: "/",
  title: "Home",
  description: null,
  nav: true,
  status: "published",
  kind: "stack",
  count: 2,
  createdAt: "2026-10-17T18:00:00.000Z",
  updatedAt: "2026-10-18T09:30:00.000Z",
};

describe("pageStatus", () => {
  it("is a draft or published, and nothing else", () => {
    expect(pageStatus.options).toEqual(["draft", "published"]);
  });
});

describe("pageEntry", () => {
  it("is a page as the admin lists it: where it stands, and how many it holds", () => {
    expect(pageEntry.parse(ENTRY)).toEqual(ENTRY);
  });

  it("is held to a page's id, a status the site has, and a count that is one", () => {
    expect(pageEntry.safeParse({ ...ENTRY, id: "1" }).success).toBe(false);
    expect(pageEntry.safeParse({ ...ENTRY, status: "archived" }).success).toBe(
      false,
    );
    expect(pageEntry.safeParse({ ...ENTRY, count: -1 }).success).toBe(false);
  });
});

describe("pageBranch", () => {
  it("is the pages at an address as items, those that hold others as folders, and the mark they were read at", () => {
    const branch = { folders: [ENTRY], files: [ENTRY], since: "3:1" };
    expect(pageBranch.parse(branch)).toEqual(branch);
    expect(pageBranch.safeParse({ files: [ENTRY] }).success).toBe(false);
    expect(pageBranch.safeParse({ folders: [] }).success).toBe(false);
  });
});
