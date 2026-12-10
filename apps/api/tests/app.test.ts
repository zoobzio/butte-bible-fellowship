// The app, over a Postgres in the process: the API of `@bbf/operations`
// as HTTP serves it, with what the server adds ahead of it.
import type { Caller } from "open-apiary";

import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { getHeader, toWebHandler } from "h3";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

import { makeApp } from "../src/app";
import { readConfig } from "../src/config";
import { connect, prepare } from "../src/database";
import { makeLocalFiles } from "../src/files";
import { makeLocalPictures } from "../src/pictures";

const ORIGIN = "http://api.test";

let database: Awaited<ReturnType<typeof connect>>;
let directory: string;
let fetch: (path: string, init?: RequestInit) => Promise<Response>;
let dispose: () => Promise<void>;

beforeAll(async () => {
  const config = readConfig({ NODE_ENV: "test" });
  database = await connect(config.database);
  await prepare(database, config.database);
  directory = await mkdtemp(join(tmpdir(), "bbf-api-"));

  const [user] = await database.owner.users.list();
  const admin: Caller = {
    scopes: ["people:read", "people:write", "content:read", "content:write"],
    user: user!.id,
  };

  // The sign-in is the server's; the tests stand in a header for it.
  const { app, apiary } = makeApp({
    connection: database,
    caller: async (event) =>
      getHeader(event, "x-test-caller") === "admin" ? admin : undefined,
    pictures: makeLocalPictures(directory, ORIGIN),
    files: makeLocalFiles(join(directory, "files"), ORIGIN),
  });
  const handler = toWebHandler(app);
  fetch = (path, init) => handler(new Request(`${ORIGIN}${path}`, init));
  dispose = () => apiary.dispose();
});

afterAll(async () => {
  await dispose();
  await database.close();
  await rm(directory, { recursive: true, force: true });
});

const asAdmin = { "x-test-caller": "admin" };

describe("the config", () => {
  it("runs a Postgres of its own in development, and asks for one in production", async () => {
    expect(readConfig({}).database).toMatchObject({
      driver: "pglite",
      migrate: true,
      roles: true,
      seed: true,
    });
    expect(readConfig({ NODE_ENV: "production" }).database).toMatchObject({
      driver: "pg",
      migrate: false,
      roles: false,
      seed: false,
    });
    await expect(
      connect(readConfig({ NODE_ENV: "production" }).database),
    ).rejects.toThrow(/BEZOAR_URL/);
  });
});

describe("the app", () => {
  it("serves the site's reads to anyone", async () => {
    const staff = await fetch("/api/web/staff");
    expect(staff.status).toBe(200);
    expect(await staff.json()).toEqual(
      expect.arrayContaining([expect.objectContaining({ role: "elder" })]),
    );
  });

  it("answers the admin's endpoints with a problem for a request with no caller", async () => {
    const people = await fetch("/api/people");
    expect(people.status).toBe(401);
    expect(people.headers.get("content-type")).toBe("application/problem+json");
    expect(await people.json()).toMatchObject({ code: "unauthorized" });
  });

  it("serves the admin's endpoints to a caller with their scopes", async () => {
    const people = await fetch("/api/people?size=2", { headers: asAdmin });
    expect(people.status).toBe(200);
    expect((await people.json()).items).toHaveLength(2);

    const events = await fetch("/api/events", { headers: asAdmin });
    expect(events.status).toBe(403);
  });

  it("serves the document of the API, and a 404 for the rest", async () => {
    const document = await fetch("/api/openapi.json");
    expect((await document.json()).paths).toHaveProperty("/web/events");
    expect((await fetch("/api/nothing")).status).toBe(404);
  });
});

describe("an upload", () => {
  const form = (file: File) => {
    const body = new FormData();
    body.set("file", file);
    return body;
  };

  it("reads the form, keeps the picture on this machine, and serves it back", async () => {
    const bytes = new Uint8Array([137, 80, 78, 71]);
    const saved = await fetch("/api/people/1/avatar", {
      method: "PATCH",
      headers: asAdmin,
      body: form(new File([bytes], "photo.png", { type: "image/png" })),
    });
    expect(saved.status).toBe(200);
    const { photo } = (await saved.json()) as { photo: string };
    expect(photo).toMatch(/^http:\/\/api\.test\/api\/avatars\/1-[\w-]+\.png$/);

    const read = await fetch(new URL(photo).pathname);
    expect(read.headers.get("content-type")).toBe("image/png");
    expect(new Uint8Array(await read.arrayBuffer())).toEqual(bytes);

    const cleared = await fetch("/api/people/1/avatar", {
      method: "DELETE",
      headers: asAdmin,
    });
    expect(cleared.status).toBe(200);
    expect((await fetch(new URL(photo).pathname)).status).toBe(404);
  });

  it("refuses what is no picture, and what is too large to be one", async () => {
    const text = await fetch("/api/people/1/avatar", {
      method: "PATCH",
      headers: asAdmin,
      body: form(new File(["text"], "notes.txt", { type: "text/plain" })),
    });
    expect(text.status).toBe(400);
    expect(await text.json()).toMatchObject({ code: "invalid_input" });

    const large = await fetch("/api/people/1/avatar", {
      method: "PATCH",
      headers: { ...asAdmin, "content-length": String(64 * 1024 * 1024) },
      body: "x",
    });
    expect(large.status).toBe(413);
    expect(await large.json()).toMatchObject({ code: "content_too_large" });
  });
});

describe("a file of the content", () => {
  const form = (file: File) => {
    const body = new FormData();
    body.set("file", file);
    return body;
  };

  const upload = (file: File) =>
    fetch("/api/content/file", {
      method: "POST",
      headers: asAdmin,
      body: form(file),
    });

  const remove = (name: string) =>
    fetch(`/api/content?path=${encodeURIComponent(encodeURIComponent(name))}`, {
      method: "DELETE",
      headers: asAdmin,
    });

  it("reads the form, keeps the file on this machine, and serves it back as what it is", async () => {
    const bytes = new Uint8Array([37, 80, 68, 70]);
    const saved = await upload(
      new File([bytes], "Bulletin 12-06.pdf", { type: "application/pdf" }),
    );
    expect(saved.status).toBe(201);
    const record = (await saved.json()) as { url: string; mime: string };
    expect(record.mime).toBe("application/pdf");
    expect(record.url).toMatch(
      /^http:\/\/api\.test\/api\/files\/[0-9a-f-]{36}\/Bulletin%2012-06\.pdf$/,
    );

    const read = await fetch(new URL(record.url).pathname);
    expect(read.headers.get("content-type")).toBe("application/pdf");
    expect(read.headers.get("content-disposition")).toBe("inline");
    expect(read.headers.get("x-content-type-options")).toBe("nosniff");
    expect(new Uint8Array(await read.arrayBuffer())).toEqual(bytes);

    expect((await remove("Bulletin 12-06.pdf")).status).toBe(204);
    expect((await fetch(new URL(record.url).pathname)).status).toBe(404);
  });

  it("hands over what could carry a script as a download, never a page of this origin", async () => {
    const saved = await upload(
      new File(["<script>alert(1)</script>"], "page.html", {
        type: "text/html",
      }),
    );
    const { url } = (await saved.json()) as { url: string };
    const read = await fetch(new URL(url).pathname);
    expect(read.headers.get("content-type")).toBe("text/html");
    expect(read.headers.get("content-disposition")).toBe("attachment");
    expect((await remove("page.html")).status).toBe(204);
  });

  it("reads nothing that is not a file it keeps", async () => {
    expect((await fetch("/api/files/nothing/at-all")).status).toBe(404);
    expect((await fetch("/api/files/..%2F..%2Fpackage.json/x")).status).toBe(
      404,
    );
  });

  it("refuses a request too large to be a file, before it is read", async () => {
    const large = await fetch("/api/content/file", {
      method: "POST",
      headers: { ...asAdmin, "content-length": String(64 * 1024 * 1024) },
      body: "x",
    });
    expect(large.status).toBe(413);
    expect(await large.json()).toMatchObject({ code: "content_too_large" });
  });
});

describe("the site's own assets", () => {
  it("shows the repository's assets in the content, built in, and refuses a write of one", async () => {
    const read = await fetch("/api/content?path=images", {
      headers: asAdmin,
    });
    expect(read.status).toBe(200);
    const { files } = (await read.json()) as {
      files: { slug: string; url: string; locked: boolean }[];
    };
    expect(files).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          slug: "church.jpg",
          mime: "image/jpeg",
          url: "/images/church.jpg",
          locked: true,
        }),
      ]),
    );

    const removed = await fetch("/api/content?path=images%2Fchurch.jpg", {
      method: "DELETE",
      headers: asAdmin,
    });
    expect(removed.status).toBe(403);
    expect(await removed.json()).toMatchObject({ code: "content_locked" });
  });
});
