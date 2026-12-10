import { describe, expect, it } from "vitest";

import { ARTICLE_MIME } from "../../src/models/content";
import {
  CONTENT_FILE_SIZE,
  CONTENT_SORT_KEYS,
  contentArticle,
  contentBody,
  contentEntry,
  contentFile,
  contentForm,
  fileAddress,
  fileBody,
  fileForm,
  contentMove,
  contentPatch,
  contentPath,
  contentQuery,
} from "../../src/input/content";

const PAGE = { slug: "about-us", title: "About Us" };

const ARTICLE = {
  type: "root",
  children: [
    {
      type: "element",
      tagName: "p",
      properties: {},
      children: [{ type: "text", value: "Our vision." }],
    },
  ],
};

const form = (value: unknown) =>
  contentForm
    .safeParse(value)
    .error?.issues.map((issue) => issue.path.join(".")) ?? [];

describe("contentPath", () => {
  it("names a page by its slug", () => {
    expect(contentPath.parse({ slug: "about-us" })).toEqual({
      slug: "about-us",
    });
    expect(contentPath.parse({ slug: "index" })).toEqual({
      slug: "index",
    });
  });

  it("rejects a slug that would not do in an address", () => {
    expect(contentPath.safeParse({ slug: "About Us" }).success).toBe(false);
    expect(contentPath.safeParse({ slug: "events/extra" }).success).toBe(false);
    expect(contentPath.safeParse({}).success).toBe(false);
  });
});

describe("fileAddress", () => {
  it("is the path of a file, as an address writes it", () => {
    const address = { path: "Bulletins/Bulletin%202026-12-06.pdf" };
    expect(fileAddress.parse(address)).toEqual(address);
  });

  it("names a path: a file is at none of the top's", () => {
    expect(fileAddress.safeParse({}).success).toBe(false);
  });
});

describe("contentBody", () => {
  it("writes a page with a slug and a title alone", () => {
    expect(contentBody.parse(PAGE)).toEqual(PAGE);
  });

  it("accepts all a page's metadata can say", () => {
    const page = { ...PAGE, description: "Who we are." };
    expect(contentBody.parse(page)).toEqual(page);
  });

  it("carries nothing of what is written on the page: that is written on its own", () => {
    expect(contentBody.parse({ ...PAGE, body: ARTICLE })).toEqual(PAGE);
  });

  it("carries no hero: that is the home page's, which is no content", () => {
    expect(
      contentBody.parse({ ...PAGE, hero: { tagline: "Welcome" } }),
    ).toEqual(PAGE);
  });

  it("needs a slug and a title", () => {
    expect(contentBody.safeParse({ title: "About Us" }).success).toBe(false);
    expect(contentBody.safeParse({ slug: "about-us" }).success).toBe(false);
    expect(contentBody.safeParse({ ...PAGE, title: "" }).success).toBe(false);
  });
});

describe("contentQuery", () => {
  it("names no folder: the path it is asked of does", () => {
    expect(contentQuery.parse({})).toEqual({});
    expect(contentQuery.parse({ folder: "4" })).toEqual({});
  });

  it("takes the mark the folder was last read at, whatever it holds", () => {
    expect(contentQuery.parse({ since: "7" })).toEqual({ since: "7" });
    expect(contentQuery.parse({ since: "2026-10-17T18:00:00.000Z" })).toEqual({
      since: "2026-10-17T18:00:00.000Z",
    });
  });

  it("searches the folder for a text, trimmed, and is no page of a listing: it carries neither a page nor a size", () => {
    expect(contentQuery.parse({ page: "2", q: " vision ", size: "5" })).toEqual(
      { q: "vision" },
    );
    expect(contentQuery.parse({ q: "" })).toEqual({ q: "" });
  });

  it("filters on the title and the slug by every text operator, and on the day last changed each way", () => {
    expect(
      contentQuery.parse({
        titleContains: "beliefs",
        titleNot: "Welcome",
        slugStartsWith: "core",
        slugEndsWith: "beliefs",
        updatedAtOnOrAfter: "2026-10-01",
        updatedAtBefore: "2026-11-01",
      }),
    ).toEqual({
      titleContains: "beliefs",
      titleNot: "Welcome",
      slugStartsWith: "core",
      slugEndsWith: "beliefs",
      updatedAtOnOrAfter: "2026-10-01",
      updatedAtBefore: "2026-11-01",
    });
    expect(contentQuery.safeParse({ titleContains: "" }).success).toBe(false);
    expect(contentQuery.safeParse({ updatedAtOn: "October" }).success).toBe(
      false,
    );
    // A column the browser does not show is filtered by nothing.
    expect(contentQuery.parse({ descriptionContains: "church" })).toEqual({});
    expect(contentQuery.parse({ createdAtOn: "2026-10-01" })).toEqual({});
  });

  it("filters on the media type as on any text: every image, by what it starts with", () => {
    expect(contentQuery.parse({ mimeStartsWith: "image/" })).toEqual({
      mimeStartsWith: "image/",
    });
    expect(
      contentQuery.parse({ mimeIs: "application/pdf", mimeNotContains: "vnd" }),
    ).toEqual({ mimeIs: "application/pdf", mimeNotContains: "vnd" });
    expect(contentQuery.safeParse({ mimeIs: "" }).success).toBe(false);
    // A size is sorted by, and filtered by nothing.
    expect(contentQuery.parse({ sizeIs: "0" })).toEqual({});
  });

  it("sorts by a column of the record, either way", () => {
    for (const sort of CONTENT_SORT_KEYS) {
      expect(contentQuery.parse({ sort })).toMatchObject({ sort });
    }
    expect(CONTENT_SORT_KEYS).toEqual([
      "title",
      "slug",
      "mime",
      "size",
      "createdAt",
      "updatedAt",
    ]);
    expect(
      contentQuery.parse({ sort: "title", direction: "desc" }),
    ).toMatchObject({ sort: "title", direction: "desc" });
    expect(contentQuery.safeParse({ sort: "description" }).success).toBe(false);
    expect(contentQuery.safeParse({ direction: "down" }).success).toBe(false);
  });
});

describe("contentEntry", () => {
  it("is a new document, by its metadata", () => {
    const entry = { kind: "document", ...PAGE, description: "Who we are." };
    expect(contentEntry.parse(entry)).toEqual(entry);
    expect(contentEntry.parse({ kind: "document", ...PAGE })).toEqual({
      kind: "document",
      ...PAGE,
    });
    expect(
      contentEntry.safeParse({ kind: "document", slug: "x" }).success,
    ).toBe(false);
    expect(
      contentEntry.safeParse({ kind: "document", ...PAGE, slug: "About Us" })
        .success,
    ).toBe(false);
  });

  it("is a new folder, by its name, trimmed, which is one step of a path", () => {
    expect(contentEntry.parse({ kind: "folder", name: " News " })).toEqual({
      kind: "folder",
      name: "News",
    });
    expect(contentEntry.safeParse({ kind: "folder" }).success).toBe(false);
    expect(
      contentEntry.safeParse({ kind: "folder", name: "a/b" }).success,
    ).toBe(false);
  });

  it("says which it is, and names no folder it is made in: its path does", () => {
    expect(contentEntry.safeParse(PAGE).success).toBe(false);
    expect(contentEntry.safeParse({ name: "News" }).success).toBe(false);
    expect(contentEntry.safeParse({ kind: "image", ...PAGE }).success).toBe(
      false,
    );
    expect(
      contentEntry.parse({ kind: "document", ...PAGE, folder: 4 }),
    ).toEqual({ kind: "document", ...PAGE });
    expect(contentBody.parse({ ...PAGE, folder: 4 })).toEqual(PAGE);
  });
});

describe("contentMove", () => {
  it("names the folder something is moved into by its path, the top by none", () => {
    expect(contentMove.parse({ parent: ["Sermon notes", "Romans"] })).toEqual({
      parent: ["Sermon notes", "Romans"],
    });
    expect(contentMove.parse({ parent: [] })).toEqual({ parent: [] });
  });

  it("needs a path, each name of it a step", () => {
    expect(contentMove.safeParse({}).success).toBe(false);
    expect(contentMove.safeParse({ parent: "Romans" }).success).toBe(false);
    expect(contentMove.safeParse({ parent: [4] }).success).toBe(false);
    for (const step of ["", "a/b", ".", ".."]) {
      expect(contentMove.safeParse({ parent: [step] }).success, step).toBe(
        false,
      );
    }
  });
});

describe("contentPatch", () => {
  it("is a move, where it names a folder to move into", () => {
    expect(contentPatch.parse({ parent: ["Romans"] })).toEqual({
      parent: ["Romans"],
    });
    expect(contentPatch.parse({ parent: [] })).toEqual({ parent: [] });
  });

  it("is what is written on a document otherwise, or nothing at all, for one left without", () => {
    expect(contentPatch.parse({ body: ARTICLE })).toEqual({ body: ARTICLE });
    expect(contentPatch.parse({})).toEqual({});
  });

  it("is refused where it is neither: what it does not know is no article", () => {
    expect(contentPatch.safeParse({ folder: 4 }).success).toBe(false);
    expect(contentPatch.safeParse({ body: ARTICLE, title: "x" }).success).toBe(
      false,
    );
    expect(contentPatch.safeParse({ parent: "Romans" }).success).toBe(false);
    expect(contentPatch.safeParse({ parent: ["a/b"] }).success).toBe(false);
    expect(contentPatch.safeParse({ body: "# Our vision" }).success).toBe(
      false,
    );
  });
});

describe("contentForm", () => {
  const FILLED = { ...PAGE, description: "Who we are." };

  it("is a page's metadata as a form holds it: its slug, its title and its description", () => {
    expect(contentForm.parse(PAGE)).toEqual(PAGE);
    expect(contentForm.parse(FILLED)).toEqual(FILLED);
    expect(Object.keys(contentForm.shape)).toEqual([
      "slug",
      "title",
      "description",
    ]);
  });

  it("trims the title, and needs one left", () => {
    expect(contentForm.parse({ ...PAGE, title: "  About Us " }).title).toBe(
      "About Us",
    );
    expect(form({ ...PAGE, title: "   " })).toEqual(["title"]);
  });

  it("checks a field on its own, as a form does as it is left", () => {
    expect(contentForm.shape.slug.safeParse("About Us").success).toBe(false);
    expect(contentForm.shape.slug.safeParse("about-us").success).toBe(true);
    expect(contentForm.shape.title.safeParse(undefined).success).toBe(false);
    expect(contentForm.shape.description.safeParse(undefined).success).toBe(
      true,
    );
  });
});

describe("fileBody", () => {
  it("is a file's metadata: its name, which is all it is called by, and its description", () => {
    const file = { slug: "Bulletin 2026-12-06.pdf", description: "Sunday’s." };
    expect(fileBody.parse(file)).toEqual(file);
    expect(fileBody.parse({ slug: "b.pdf" })).toEqual({ slug: "b.pdf" });
    expect(contentBody.safeParse(file).success).toBe(false);
  });

  it("carries no title: one written with it is dropped", () => {
    expect(fileBody.parse({ slug: "b.pdf", title: "B" })).toEqual({
      slug: "b.pdf",
    });
  });

  it("needs a name that is one step of a path", () => {
    expect(fileBody.safeParse({ slug: "a/b.pdf" }).success).toBe(false);
    expect(fileBody.safeParse({ description: "B" }).success).toBe(false);
  });
});

describe("fileForm", () => {
  it("is the form of a file's metadata: its name and its description, and no title", () => {
    expect(Object.keys(fileForm.shape)).toEqual(["slug", "description"]);
    expect(Object.keys(contentForm.shape)).toContain("title");
    expect(fileForm.shape.slug.safeParse("Bulletin.pdf").success).toBe(true);
    expect(fileForm.shape.slug.safeParse("a/b").success).toBe(false);
  });
});

describe("contentFile", () => {
  const file = (size: number, type = "application/pdf") =>
    new File([new Uint8Array(size)], "bulletin.pdf", { type });

  it("is a file of any media type, or of none it names", () => {
    for (const type of ["application/pdf", "image/png", "text/csv", ""]) {
      expect(contentFile.safeParse(file(8, type)).success, type).toBe(true);
    }
  });

  it("is not empty, and holds 4 MB at most", () => {
    expect(contentFile.safeParse(file(0)).success).toBe(false);
    expect(contentFile.safeParse(file(CONTENT_FILE_SIZE)).success).toBe(true);
    expect(contentFile.safeParse(file(CONTENT_FILE_SIZE + 1)).success).toBe(
      false,
    );
  });

  it("is never an article: that is written in the admin, and not uploaded", () => {
    expect(contentFile.safeParse(file(8, ARTICLE_MIME)).success).toBe(false);
  });

  it("is a file, and nothing that only names one", () => {
    expect(contentFile.safeParse("bulletin.pdf").success).toBe(false);
  });
});

describe("contentArticle", () => {
  it("takes what is written on a page as a tree, never as a string", () => {
    expect(contentArticle.parse({ body: ARTICLE })).toEqual({ body: ARTICLE });
    expect(contentArticle.safeParse({ body: "# Our vision" }).success).toBe(
      false,
    );
  });

  it("takes nothing at all, for a page left without", () => {
    expect(contentArticle.parse({})).toEqual({});
  });
});
