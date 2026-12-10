import { describe, expect, it } from "vitest";

import {
  ARTICLE_MIME,
  FILE_NAME_LENGTH,
  contentRecord,
  contentRecords,
  fileName,
  mime,
  storedFile,
} from "../../src/models/content";

const BODY = {
  type: "root",
  children: [
    {
      type: "element",
      tagName: "div",
      properties: { dataDirective: "invite-card" },
      children: [
        {
          type: "element",
          tagName: "p",
          properties: {},
          children: [{ type: "text", value: "You’re invited." }],
        },
      ],
    },
  ],
};

const HOME = {
  id: 1,
  mime: ARTICLE_MIME,
  slug: "index",
  title: "Butte Bible Fellowship",
  description: "A non-denominational local church.",
  body: BODY,
  size: 2048,
  createdAt: "2026-10-17T18:00:00.000Z",
  updatedAt: "2026-10-18T09:30:00.000Z",
};

const BARE = {
  id: 2,
  mime: ARTICLE_MIME,
  slug: "sermons",
  title: "Sermons",
  size: 0,
  createdAt: "2026-10-17T18:00:00.000Z",
  updatedAt: "2026-10-17T18:00:00.000Z",
};

describe("mime", () => {
  it("is a media type as a document is served: lowercase, a type over a subtype, no parameters", () => {
    for (const type of [
      ARTICLE_MIME,
      "image/png",
      "image/svg+xml",
      "application/pdf",
      "application/vnd.ms-excel",
      "font/woff2",
    ]) {
      expect(mime.parse(type), type).toBe(type);
    }
    for (const type of [
      "",
      "pdf",
      "image/",
      "/png",
      "Image/PNG",
      "image/png; q=1",
      "image / png",
    ]) {
      expect(mime.safeParse(type).success, type).toBe(false);
    }
  });

  it("names an article as the site's own type", () => {
    expect(ARTICLE_MIME).toBe("application/vnd.bbf.article+json");
  });
});

describe("contentRecord", () => {
  it("accepts a page with all it can say, the site's blocks in its body", () => {
    expect(contentRecord.parse(HOME)).toEqual(HOME);
  });

  it("accepts a page with a title and nothing written", () => {
    expect(contentRecord.parse(BARE)).toEqual(BARE);
  });

  it("needs an id, a media type, a slug, a title, a size and its dates", () => {
    for (const key of [
      "id",
      "mime",
      "slug",
      "title",
      "size",
      "createdAt",
      "updatedAt",
    ]) {
      const { [key]: _, ...rest } = BARE as Record<string, unknown>;
      expect(contentRecord.safeParse(rest).success, key).toBe(false);
    }
  });

  it("is of any media type, and holds whole bytes, none at the least", () => {
    expect(contentRecord.parse({ ...BARE, mime: "image/png" }).mime).toBe(
      "image/png",
    );
    expect(contentRecord.safeParse({ ...BARE, mime: "image" }).success).toBe(
      false,
    );
    expect(contentRecord.safeParse({ ...BARE, size: -1 }).success).toBe(false);
    expect(contentRecord.safeParse({ ...BARE, size: 1.5 }).success).toBe(false);
  });

  it("is named by one step of a path: an article's slug, or a file's name", () => {
    for (const slug of ["about-us", "About Us", "Bulletin 2026-12-06.pdf"]) {
      expect(contentRecord.parse({ ...BARE, slug }).slug).toBe(slug);
    }
    for (const slug of ["", "events/extra", "what?", "100%", "#1", ".."]) {
      expect(contentRecord.safeParse({ ...BARE, slug }).success, slug).toBe(
        false,
      );
    }
  });

  it("is a file where it carries the URL the file is read at, and an article where it carries none", () => {
    const file = {
      ...BARE,
      mime: "application/pdf",
      slug: "Bulletin.pdf",
      url: "https://files.test/content/Bulletin-x7Yq.pdf",
    };
    expect(contentRecord.parse(file)).toEqual(file);
    expect(contentRecord.parse(BARE).url).toBeUndefined();
    expect(
      contentRecord.safeParse({ ...file, url: "Bulletin.pdf" }).success,
    ).toBe(false);
  });

  it("is built in where it is marked locked: no row's, its id below zero, read at its path on the site", () => {
    const asset = {
      ...BARE,
      id: -3,
      folder: -2,
      mime: "image/jpeg",
      slug: "church.jpg",
      url: "/images/church.jpg",
      locked: true,
    };
    expect(contentRecord.parse(asset)).toEqual(asset);
    expect(contentRecord.parse(BARE).locked).toBeUndefined();
    expect(contentRecord.safeParse({ ...asset, locked: false }).success).toBe(
      false,
    );
    for (const url of [
      "//elsewhere.test/church.jpg",
      "/",
      "images/church.jpg",
    ]) {
      expect(contentRecord.safeParse({ ...asset, url }).success).toBe(false);
    }
  });

  it("rejects a body that is not a tree, and carries no hero", () => {
    expect(contentRecord.safeParse({ ...BARE, body: "# Hello" }).success).toBe(
      false,
    );
    expect(
      contentRecord.parse({ ...BARE, hero: { tagline: "Welcome" } }),
    ).toEqual(BARE);
  });
});

describe("contentRecords", () => {
  it("is the pages of one folder, each a record, the folder it is filed in with it", () => {
    const filed = [{ ...HOME, folder: 3 }, BARE];
    expect(contentRecords.parse(filed)).toEqual(filed);
    expect(contentRecords.parse([])).toEqual([]);
    expect(contentRecords.safeParse([{ id: 1 }]).success).toBe(false);
    expect(contentRecords.safeParse([{ ...BARE, folder: 1.5 }]).success).toBe(
      false,
    );
  });
});

describe("fileName", () => {
  it("is a file's name, its extension with it, trimmed", () => {
    expect(fileName.parse(" Bulletin 2026-12-06.pdf ")).toBe(
      "Bulletin 2026-12-06.pdf",
    );
    expect(fileName.parse("logo")).toBe("logo");
  });

  it("is one step of a path, and no longer than a name may be", () => {
    for (const name of [
      "",
      "  ",
      "a/b",
      "a\\b",
      "what?",
      "#1",
      "100%",
      ".",
      "..",
    ]) {
      expect(fileName.safeParse(name).success, name).toBe(false);
    }
    expect(fileName.safeParse("a".repeat(FILE_NAME_LENGTH)).success).toBe(true);
    expect(fileName.safeParse("a".repeat(FILE_NAME_LENGTH + 1)).success).toBe(
      false,
    );
  });
});

describe("storedFile", () => {
  const FILE = {
    mime: "application/pdf",
    size: 2048,
    url: "https://files.test/content/Bulletin-x7Yq.pdf",
    updatedAt: "2026-10-18T09:30:00.000Z",
  };

  it("is a file as whoever serves it reads it: its kind, its size and where its store keeps it", () => {
    expect(storedFile.parse(FILE)).toEqual(FILE);
  });

  it("is read in a store, and not at a path of the site", () => {
    for (const url of ["/images/church.jpg", "", undefined]) {
      expect(storedFile.safeParse({ ...FILE, url }).success, url).toBe(false);
    }
  });
});
