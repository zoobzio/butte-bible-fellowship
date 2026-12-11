import { describe, expect, it, vi } from "vitest";

import { BIO, HOME } from "#test/support/records";
import { useContentBody } from "~/composables/content/body";

const paragraph = (value: string) => ({
  type: "root" as const,
  children: [
    {
      type: "element" as const,
      tagName: "p",
      properties: {},
      children: [{ type: "text" as const, value }],
    },
  ],
});

/** Where the body of the page the tests write is written. */
const ADDRESS = { content: ["index"] };

const useBody = (record: Parameters<typeof useContentBody>[0]) =>
  useContentBody(record, ADDRESS);

/** Writes over the whole body, as typing over a selection does. */
const write = (bio: ReturnType<typeof useContentBody>, text: string) =>
  bio.editor.run((chain) => chain.selectAll().insertContent(text));

describe("useContentBody", () => {
  it("is the body's editor, on the record's body as a page, not yet edited", () => {
    const bio = useBody(HOME);
    expect(bio.editor.id).toBe("content-body");
    expect(bio.editor.document).toBe("<p>Has served since 2010.</p>");
    expect(bio.editing.value).toBe(false);
    expect(bio.dirty.value).toBe(false);
    expect(bio.error.value).toBeNull();
  });

  it("opens empty for a page with nothing written", () => {
    const { body: _, ...bare } = HOME;
    expect(useBody(bare).editor.empty).toBe(true);
  });

  it("starts over from the record, whatever the last visit left", () => {
    write(useBody(HOME), "Someone else.");
    expect(useBody(HOME).editor.document).toBe("<p>Has served since 2010.</p>");
  });

  it("knows the body has changed once it is written in", () => {
    const bio = useBody(HOME);
    write(bio, "Since 2010.");
    expect(bio.dirty.value).toBe(true);
    expect(bio.editor.document).toBe("<p>Since 2010.</p>");
  });

  it("saves the body as a patch of its own, as the tree the site renders, and ends the edit", async () => {
    const fetch = vi.fn(async () => ({
      ...HOME,
      body: paragraph("Since 2010."),
    }));
    vi.stubGlobal("$fetch", fetch);
    const bio = useBody(HOME);
    write(bio, "Since 2010.");
    const saving = bio.save();
    expect(bio.saving.value).toBe(true);
    await saving;
    expect(fetch).toHaveBeenCalledTimes(1);
    expect(fetch).toHaveBeenCalledWith("/api/content", {
      query: { path: "index" },
      method: "PATCH",
      body: { body: paragraph("Since 2010.") },
    });
    expect(bio.saving.value).toBe(false);
    expect(bio.dirty.value).toBe(false);
    expect(bio.view.value).toBe(1);
    expect(bio.editor.document).toBe("<p>Since 2010.</p>");
    expect(bio.error.value).toBeNull();
  });

  it("writes nothing once the editor is emptied", async () => {
    const { body: _, ...bare } = HOME;
    const fetch = vi.fn(async () => bare);
    vi.stubGlobal("$fetch", fetch);
    const bio = useBody(HOME);
    bio.editor.run((chain) => chain.clearContent(true));
    expect(bio.editor.empty).toBe(true);
    await bio.save();
    expect(fetch).toHaveBeenCalledWith("/api/content", {
      query: { path: "index" },
      method: "PATCH",
      body: {},
    });
    expect(bio.editor.empty).toBe(true);
  });

  it("puts back what was last saved when the edit is cancelled", async () => {
    const fetch = vi.fn(async () => ({
      ...HOME,
      body: paragraph("Since 2010."),
    }));
    vi.stubGlobal("$fetch", fetch);
    const bio = useBody(HOME);
    write(bio, "A slip of the keys.");
    bio.cancel();
    expect(fetch).not.toHaveBeenCalled();
    expect(bio.editor.document).toBe("<p>Has served since 2010.</p>");
    expect(bio.dirty.value).toBe(false);
    expect(bio.view.value).toBe(1);

    write(bio, "Since 2010.");
    await bio.save();
    write(bio, "Another slip.");
    bio.cancel();
    expect(bio.editor.document).toBe("<p>Since 2010.</p>");
    expect(bio.view.value).toBe(3);
  });

  it("says what went wrong when the save fails, and stays open on what was written, until the next try", async () => {
    const fetch = vi.fn(async (): Promise<unknown> => {
      throw new Error("The server is away.");
    });
    vi.stubGlobal("$fetch", fetch);
    const bio = useBody(HOME);
    write(bio, "Since 2010.");
    await bio.save();
    expect(bio.error.value).toBe("The server is away.");
    expect(bio.saving.value).toBe(false);
    expect(bio.dirty.value).toBe(true);
    expect(bio.view.value).toBe(0);
    expect(bio.editor.document).toBe("<p>Since 2010.</p>");

    fetch.mockResolvedValueOnce({ ...HOME, body: BIO });
    await bio.save();
    expect(bio.error.value).toBeNull();
  });

  it("saves once at a time, and is not cancelled under a save", async () => {
    let answer = (_: unknown) => {};
    const fetch = vi.fn(
      () => new Promise<unknown>((resolve) => (answer = resolve)),
    );
    vi.stubGlobal("$fetch", fetch);
    const bio = useBody(HOME);
    write(bio, "Since 2010.");
    const first = bio.save();
    await bio.save();
    bio.cancel();
    expect(bio.view.value).toBe(0);
    expect(bio.editor.document).toBe("<p>Since 2010.</p>");
    answer({ ...HOME, body: paragraph("Since 2010.") });
    await first;
    expect(fetch).toHaveBeenCalledTimes(1);
    expect(bio.view.value).toBe(1);
  });
  const element = (
    tagName: string,
    properties: Record<string, string>,
    ...children: object[]
  ) => ({ type: "element" as const, tagName, properties, children });
  const text = (value: string) => ({ type: "text" as const, value });

  /** A page as the site holds it: a line, its cards, and its map last. */
  const CONNECT = {
    type: "root" as const,
    children: [
      element("p", {}, text("Find us.")),
      element(
        "div",
        { dataDirective: "connect-grid" },
        element(
          "div",
          { dataDirective: "connect-card" },
          element("h2", {}, text("Visit Us")),
          element(
            "p",
            {},
            element("a", { href: "tel:5308920521" }, text("530-892-0521")),
          ),
        ),
      ),
      element("div", {
        dataDirective: "map-embed",
        dataSrc: "https://maps.example.com/?q=church",
        dataTitle: "Map to the church",
      }),
    ],
  };

  it("keeps the site's blocks through an edit: a page's cards and its map are saved as they were", async () => {
    const record = { ...HOME, body: CONNECT };
    const fetch = vi.fn(async () => record);
    vi.stubGlobal("$fetch", fetch);
    const body = useBody(record);
    expect(body.editor.document).toContain('data-directive="connect-card"');
    body.editor.run((chain) =>
      chain.setTextSelection(1).insertContent("Come and "),
    );
    expect(body.dirty.value).toBe(true);
    await body.save();
    const [first, ...rest] = CONNECT.children;
    expect(fetch).toHaveBeenCalledWith("/api/content", {
      query: { path: "index" },
      method: "PATCH",
      body: {
        body: {
          type: "root",
          children: [element("p", {}, text("Come and Find us.")), ...rest],
        },
      },
    });
    expect(first).toEqual(element("p", {}, text("Find us.")));
    expect(body.error.value).toBeNull();
  });

  it("writes the body of one of the site's own pages where that page is written, and reads what answers, whatever else it carries", async () => {
    const fetch = vi.fn(async () => ({
      title: "Connect",
      description: "We’d love to meet you.",
      address: "2255 Pillsbury Road, Chico, California 95926",
      body: paragraph("Since 2010."),
      updatedAt: "2026-10-18T09:30:00.000Z",
    }));
    vi.stubGlobal("$fetch", fetch);
    const body = useContentBody({ body: BIO }, { site: "connect" });
    write(body, "Since 2010.");
    await body.save();
    expect(fetch).toHaveBeenCalledWith("/api/site/connect/body", {
      method: "PATCH",
      body: { body: paragraph("Since 2010.") },
    });
    expect(body.error.value).toBeNull();
    expect(body.editor.document).toBe("<p>Since 2010.</p>");
  });
});
