import { contentRecord, page, storedFile } from "@bbf/schema";
import { describe, expect, it } from "vitest";

import {
  toContentDocument,
  toContentRecord,
  toStoredFile,
} from "../../src/dto/content";

const heading = (tagName: string, value: string, properties = {}) => ({
  type: "element",
  tagName,
  properties,
  children: [{ type: "text", value }],
});

const BODY = {
  type: "root",
  children: [
    heading("h1", "Our Vision"),
    {
      type: "element",
      tagName: "div",
      properties: { dataDirective: "invite-card" },
      children: [heading("h3", "New to Chico?")],
    },
    heading("h2", "Our Vision"),
  ],
};

const HOME = {
  slug: "index",
  title: "Butte Bible Fellowship",
  description: "A local church.",
  body: BODY,
};

const BARE = {
  slug: "membership",
  title: "Membership",
  description: null,
  body: null,
};

const STAMPS = {
  id: 4,
  folder_id: null,
  mime: "application/vnd.bbf.article+json",
  size: 512,
  url: null,
  created_at: new Date("2026-10-17T18:00:00.000Z"),
  updated_at: new Date("2026-10-18T09:30:00.000Z"),
};

describe("toContentRecord", () => {
  it("is a page as the admin reads it: every column, its dates as text", () => {
    const record = toContentRecord({ ...HOME, ...STAMPS });
    expect(record).toEqual({
      id: 4,
      mime: "application/vnd.bbf.article+json",
      slug: "index",
      title: "Butte Bible Fellowship",
      description: "A local church.",
      body: BODY,
      size: 512,
      createdAt: "2026-10-17T18:00:00.000Z",
      updatedAt: "2026-10-18T09:30:00.000Z",
    });
    expect(contentRecord.parse(record)).toEqual(record);
  });

  it("carries the folder a page is filed in", () => {
    const record = toContentRecord({ ...BARE, ...STAMPS, folder_id: 7 });
    expect(record.folder).toBe(7);
    expect(contentRecord.parse(record)).toEqual(record);
  });

  it("leaves out what a row has null in", () => {
    const record = toContentRecord({ ...BARE, ...STAMPS });
    expect(record.folder).toBeUndefined();
    expect(record.description).toBeUndefined();
    expect(record.body).toBeUndefined();
    expect(contentRecord.safeParse(record).success).toBe(true);
  });

  it("carries where a file is read, with its own media type", () => {
    const record = toContentRecord({
      ...BARE,
      ...STAMPS,
      slug: "Bulletin.pdf",
      mime: "application/pdf",
      url: "https://files.test/content/Bulletin-x7Yq.pdf",
    });
    expect(record).toMatchObject({
      slug: "Bulletin.pdf",
      mime: "application/pdf",
      url: "https://files.test/content/Bulletin-x7Yq.pdf",
    });
    expect(contentRecord.parse(record)).toEqual(record);
  });

  it("refuses a body the schema would not accept", () => {
    expect(() =>
      toContentRecord({ ...BARE, ...STAMPS, body: "# Hello" }),
    ).toThrow();
  });
});

describe("toContentDocument", () => {
  it("is a page as the site reads it: its front matter over what is written", () => {
    const document = toContentDocument(HOME);
    expect(document.type).toBe("root");
    expect(document.data.matter).toEqual({
      title: "Butte Bible Fellowship",
      description: "A local church.",
    });
    expect(page.parse(document.data.matter)).toEqual(document.data.matter);
    expect(document.children).toHaveLength(3);
  });

  it("gives every heading an id, for a page's table of contents, each its own", () => {
    const [first, card, second] = toContentDocument(HOME).children;
    expect(first).toMatchObject({ properties: { id: "our-vision" } });
    expect(second).toMatchObject({ properties: { id: "our-vision-1" } });
    expect(card).toMatchObject({
      properties: { dataDirective: "invite-card" },
      children: [{ tagName: "h3", properties: { id: "new-to-chico" } }],
    });
  });

  it("starts the ids over for each page, and leaves the row as it was", () => {
    toContentDocument(HOME);
    expect(toContentDocument(HOME).children[0]).toMatchObject({
      properties: { id: "our-vision" },
    });
    expect(BODY.children[0]!.properties).toEqual({});
  });

  it("is an empty document for a page nothing is written on", () => {
    expect(toContentDocument(BARE)).toEqual({
      type: "root",
      data: { matter: { title: "Membership" } },
      children: [],
    });
  });
});

describe("toStoredFile", () => {
  it("is a file as whoever serves it reads it: its kind, its size, where it is kept, its date as text", () => {
    const file = toStoredFile({
      mime: "application/pdf",
      size: 2048,
      url: "https://files.test/content/Bulletin-x7Yq.pdf",
      updated_at: new Date("2026-10-18T09:30:00.000Z"),
    });
    expect(file).toEqual({
      mime: "application/pdf",
      size: 2048,
      url: "https://files.test/content/Bulletin-x7Yq.pdf",
      updatedAt: "2026-10-18T09:30:00.000Z",
    });
    expect(storedFile.parse(file)).toEqual(file);
  });
});
