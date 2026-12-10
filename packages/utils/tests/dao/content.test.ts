import { FILE_NAME_LENGTH, contentBody, fileName } from "@bbf/schema";
import { describe, expect, it } from "vitest";

import {
  toContentArguments,
  toContentDraftArguments,
  toContentFileArguments,
  toFileMime,
  toFileName,
} from "../../src/dao/content";

describe("toContentArguments", () => {
  it("writes what a body leaves out as null", () => {
    const body = contentBody.parse({ slug: "index", title: "Home" });
    expect(toContentArguments(body)).toEqual({
      slug: "index",
      title: "Home",
      description: null,
    });
  });

  it("carries every field a body says", () => {
    const body = contentBody.parse({
      slug: "index",
      title: "Butte Bible Fellowship",
      description: "A local church.",
    });
    expect(toContentArguments(body)).toEqual({
      slug: "index",
      title: "Butte Bible Fellowship",
      description: "A local church.",
    });
  });
});

describe("toContentDraftArguments", () => {
  it("is the metadata, and the folder the page is made in", () => {
    const body = contentBody.parse({ slug: "news", title: "News" });
    expect(toContentDraftArguments(body, 3)).toEqual({
      slug: "news",
      title: "News",
      description: null,
      folder_id: 3,
    });
  });

  it("writes no folder as null: the page is made at the top", () => {
    const body = contentBody.parse({ slug: "news", title: "News" });
    expect(toContentDraftArguments(body).folder_id).toBeNull();
  });
});

describe("toFileName", () => {
  it("keeps a name that is one step of a path as it is, trimmed", () => {
    expect(toFileName("Bulletin 2026-12-06.pdf")).toBe(
      "Bulletin 2026-12-06.pdf",
    );
    expect(toFileName("  logo.png ")).toBe("logo.png");
  });

  it("writes what an address reads as something else as a hyphen", () => {
    expect(toFileName("50% off? #1/2\\3.pdf")).toBe("50- off- -1-2-3.pdf");
  });

  it("names what is left with no name of its own", () => {
    for (const name of ["", "   ", ".", ".."]) {
      expect(toFileName(name), name).toBe("file");
    }
  });

  it("cuts a name too long short of its extension, which it keeps", () => {
    const cut = toFileName(`${"a".repeat(300)}.pdf`);
    expect(cut).toHaveLength(FILE_NAME_LENGTH);
    expect(cut.endsWith(".pdf")).toBe(true);
    expect(toFileName("a".repeat(300))).toHaveLength(FILE_NAME_LENGTH);
  });

  it("is always a name the schema takes", () => {
    for (const name of ["a/b", "?", `${"é".repeat(400)}.jpeg`, "..", "x"]) {
      expect(fileName.safeParse(toFileName(name)).success, name).toBe(true);
    }
  });
});

describe("toFileMime", () => {
  it("is the media type as written, lowercase and without its parameters", () => {
    expect(toFileMime("application/pdf")).toBe("application/pdf");
    expect(toFileMime("Text/Plain; charset=utf-8")).toBe("text/plain");
  });

  it("is of no kind in particular where none is named, or none that reads as one", () => {
    expect(toFileMime("")).toBe("application/octet-stream");
    expect(toFileMime("pdf")).toBe("application/octet-stream");
  });
});

describe("toContentFileArguments", () => {
  const file = new File([new Uint8Array(12)], "Bulletin 12/06.pdf", {
    type: "application/pdf",
  });

  it("is the file as it is kept: named and titled by its own name, of its type and size, read at the URL given", () => {
    expect(toContentFileArguments(file, "https://files.test/b.pdf", 3)).toEqual(
      {
        slug: "Bulletin 12-06.pdf",
        title: "Bulletin 12-06.pdf",
        description: null,
        folder_id: 3,
        mime: "application/pdf",
        size: 12,
        url: "https://files.test/b.pdf",
      },
    );
  });

  it("writes no folder as null: the file is kept at the top", () => {
    expect(
      toContentFileArguments(file, "https://files.test/b.pdf").folder_id,
    ).toBeNull();
  });
});
