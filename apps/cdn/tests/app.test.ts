// The CDN, over a content and a store of the tests: a path answered with
// the content's file, the site's asset under it, or nothing.
import type { StoredFile } from "@bbf/schema/types";

import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";

import { EDGE_AGE, makeCdn } from "../src/app";
import { makeAssets } from "../src/assets";
import { locate, readConfig } from "../src/config";
import { tagOf, tagsOf } from "../src/tags";

const ORIGIN = "http://cdn.test";

const AT = "2026-12-01T18:00:00.000Z";

/** The content's files, by the path of each as an address writes it. */
const content = new Map<string, StoredFile>();

/** What the store holds, by the URL of each file. */
const store = new Map<string, string>();

/** What was asked of the content and of the store, in order. */
const asked: string[] = [];

/** Whether the API answers at all. */
let down = false;

let directory: string;
let cdn: ReturnType<typeof makeCdn>;

const get = (path: string, init?: RequestInit) =>
  cdn(new Request(`${ORIGIN}${path}`, init));

/** Keeps a file in the content at a path, and in the store. */
const keep = (path: string, text: string, mime = "application/pdf") => {
  const url = `https://files.test/content/${content.size}`;
  store.set(url, text);
  content.set(path, { mime, size: text.length, url, updatedAt: AT });
  return url;
};

beforeAll(async () => {
  directory = await mkdtemp(join(tmpdir(), "bbf-cdn-"));
  await mkdir(join(directory, "images"));
  await writeFile(join(directory, "images", "church.jpg"), "a church");
  await writeFile(join(directory, "mark.svg"), "<svg/>");
  await writeFile(join(directory, "secret.txt"), "unlisted");
  cdn = makeCdn({
    file: async (path) => {
      asked.push(`content ${path}`);
      if (down) throw new Error("The API is down");
      return content.get(path) ?? null;
    },
    assets: makeAssets(directory, {
      at: AT,
      files: [
        { path: "images/church.jpg", size: 8, mime: "image/jpeg" },
        { path: "mark.svg", size: 6, mime: "image/svg+xml" },
      ],
    }),
    fetch: async (url) => {
      asked.push(`store ${url}`);
      const text = store.get(url);
      return text === undefined
        ? new Response(null, { status: 404 })
        : new Response(text);
    },
  });
});

beforeEach(() => {
  content.clear();
  store.clear();
  asked.length = 0;
  down = false;
});

afterAll(() => rm(directory, { recursive: true, force: true }));

describe("a file of the content", () => {
  it("is served at its path, read from the store the content says it is kept in", async () => {
    const url = keep("Bulletins/Bulletin%202026-12-06.pdf", "%PDF");
    const read = await get("/Bulletins/Bulletin%202026-12-06.pdf");
    expect(read.status).toBe(200);
    expect(await read.text()).toBe("%PDF");
    expect(read.headers.get("content-type")).toBe("application/pdf");
    expect(read.headers.get("content-length")).toBe("4");
    expect(read.headers.get("last-modified")).toBe(
      "Tue, 01 Dec 2026 18:00:00 GMT",
    );
    expect(asked).toEqual([
      "content Bulletins/Bulletin%202026-12-06.pdf",
      `store ${url}`,
    ]);
  });

  it("is kept by Vercel's cache under the tags of its path, and checked by a browser on every read", async () => {
    keep("Bulletins/2026/December.pdf", "%PDF");
    const read = await get("/Bulletins/2026/December.pdf");
    expect(read.headers.get("cache-control")).toBe(
      "public, max-age=0, must-revalidate",
    );
    expect(read.headers.get("vercel-cdn-cache-control")).toBe(
      `max-age=${EDGE_AGE}`,
    );
    expect(read.headers.get("vercel-cache-tag")).toBe(
      [
        tagOf(["Bulletins"]),
        tagOf(["Bulletins", "2026"]),
        tagOf(["Bulletins", "2026", "December.pdf"]),
      ].join(","),
    );
    expect(read.headers.get("access-control-allow-origin")).toBe("*");
  });

  it("is not read again by whoever holds it, nor for a request that asks what it is", async () => {
    keep("Bulletin.pdf", "%PDF");
    const etag = (await get("/Bulletin.pdf")).headers.get("etag")!;
    asked.length = 0;

    const again = await get("/Bulletin.pdf", {
      headers: { "if-none-match": `W/${etag}` },
    });
    expect(again.status).toBe(304);
    expect(again.body).toBeNull();
    expect(again.headers.get("etag")).toBe(etag);

    const head = await get("/Bulletin.pdf", { method: "HEAD" });
    expect(head.status).toBe(200);
    expect(head.headers.get("content-length")).toBe("4");
    expect(head.body).toBeNull();
    expect(asked).toEqual(["content Bulletin.pdf", "content Bulletin.pdf"]);

    // A file changed is another file to whoever holds the last.
    content.set("Bulletin.pdf", {
      ...content.get("Bulletin.pdf")!,
      updatedAt: "2026-12-02T18:00:00.000Z",
    });
    const changed = await get("/Bulletin.pdf", {
      headers: { "if-none-match": etag },
    });
    expect(changed.status).toBe(200);
  });

  it("is shown as it is where it can carry no script, and in a sandbox where it can", async () => {
    keep("Bulletin.pdf", "%PDF");
    keep("page.html", "<script>", "text/html");
    const plain = await get("/Bulletin.pdf");
    expect(plain.headers.get("x-content-type-options")).toBe("nosniff");
    expect(plain.headers.has("content-security-policy")).toBe(false);
    expect(
      (await get("/page.html")).headers.get("content-security-policy"),
    ).toBe("default-src 'none'; sandbox");
  });

  it("is a 502 no cache keeps when its store does not answer with it", async () => {
    keep("Bulletin.pdf", "%PDF");
    store.clear();
    const read = await get("/Bulletin.pdf");
    expect(read.status).toBe(502);
    expect(read.headers.get("cache-control")).toBe("no-store");
  });
});

describe("an asset of the site", () => {
  it("is served at its path where the content has no file", async () => {
    const read = await get("/images/church.jpg");
    expect(read.status).toBe(200);
    expect(await read.text()).toBe("a church");
    expect(read.headers.get("content-type")).toBe("image/jpeg");
    expect(read.headers.get("vercel-cache-tag")).toBe(
      tagsOf(["images", "church.jpg"]).join(","),
    );
    expect(asked).toEqual(["content images/church.jpg"]);
    expect(
      (await get("/mark.svg")).headers.get("content-security-policy"),
    ).toBe("default-src 'none'; sandbox");
  });

  it("stands under a file of the content at its path", async () => {
    keep("images/church.jpg", "another church", "image/png");
    const read = await get("/images/church.jpg");
    expect(await read.text()).toBe("another church");
    expect(read.headers.get("content-type")).toBe("image/png");
  });

  it("is served, and kept by no cache, when the API does not say what stands over it", async () => {
    down = true;
    const read = await get("/images/church.jpg");
    expect(read.status).toBe(200);
    expect(await read.text()).toBe("a church");
    expect(read.headers.get("cache-control")).toBe("no-store");
    expect(read.headers.has("vercel-cdn-cache-control")).toBe(false);

    const missing = await get("/Bulletin.pdf");
    expect(missing.status).toBe(502);
    expect(missing.headers.get("cache-control")).toBe("no-store");
  });
});

describe("a path with nothing at it", () => {
  it("is a 404 no cache keeps", async () => {
    for (const path of ["/nowhere.pdf", "/images", "/images/nowhere.jpg"]) {
      const missing = await get(path);
      expect(missing.status, path).toBe(404);
      expect(missing.headers.get("cache-control"), path).toBe("no-store");
    }
  });

  it("is a 404 with nothing asked where it could be no path of the content", async () => {
    for (const path of ["/", "/images%2Fchurch.jpg", "/100%25", "/%E0%A4%A"]) {
      expect((await get(path)).status, path).toBe(404);
    }
    expect(asked).toEqual([]);
  });

  it("serves no file of the directory the list of the assets leaves out", async () => {
    // An address reads `..` as the folder above before it is a path at all.
    for (const path of ["/secret.txt", "/images/%2e%2e/secret.txt"]) {
      expect((await get(path)).status, path).toBe(404);
    }
  });

  it("answers a read and nothing else", async () => {
    const refused = await get("/images/church.jpg", { method: "POST" });
    expect(refused.status).toBe(405);
    expect(refused.headers.get("allow")).toBe("GET, HEAD");
  });
});

describe("the tags", () => {
  it("names a path and every folder above it, each a tag the cache takes", () => {
    const tags = tagsOf(["Sermon notes", "Romans, 1–8", "Notes.pdf"]);
    expect(tags).toHaveLength(3);
    expect(tags[0]).toBe(tagOf(["Sermon notes"]));
    for (const tag of tags) expect(tag).toMatch(/^path-[0-9a-f]{32}$/);
    expect(new Set(tags).size).toBe(3);
    expect(tagOf(["a", "b"])).not.toBe(tagOf(["a/b", ""]));
  });
});

describe("the config", () => {
  it("asks the API of `pnpm dev` in development, and to be told of one in production", () => {
    expect(readConfig({})).toEqual({ api: "http://localhost:3002/api" });
    expect(() => readConfig({ NODE_ENV: "production" })).toThrow(/API_HOST/);
    expect(
      readConfig({
        NODE_ENV: "production",
        API_HOST: "https://api.test/api/",
        PUBLIC_ORIGIN: "https://admin.test/",
      }),
    ).toEqual({ api: "https://api.test/api", origin: "https://admin.test" });
  });
});

describe("where a file is read", () => {
  const config = {
    api: "http://api:3002/api",
    origin: "http://localhost:3001",
  };

  it("is where the API says, but for a file it keeps itself and addresses under the admin's origin", () => {
    expect(
      locate(config, "http://localhost:3001/api/files/key/Bulletin.pdf"),
    ).toBe("http://api:3002/api/files/key/Bulletin.pdf");
    for (const url of [
      "https://example.public.blob.vercel-storage.com/content/Bulletin-x7Yq.pdf",
      "http://localhost:3001/images/church.jpg",
    ]) {
      expect(locate(config, url), url).toBe(url);
    }
    expect(
      locate(
        { api: config.api },
        "http://localhost:3001/api/files/key/Bulletin.pdf",
      ),
    ).toBe("http://localhost:3001/api/files/key/Bulletin.pdf");
  });
});
