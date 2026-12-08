// The API as a server hosts it: the built bundle, over a database with a
// service for each of its roles, each endpoint called by its id. The tests
// read the build, so build before you test.
import type { Caller, Log } from "open-apiary";
import type { FeedVideo } from "../src/types/feed";
import type { PictureStore } from "../src/types/pictures";
import type { YoutubeProvider } from "../src/types/sermons";

import { LogContract, UnfilledContractsError, makeApiary } from "open-apiary";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

import {
  ConnectionContract,
  PicturesContract,
  YoutubeContract,
} from "../.output/contracts.mjs";
import bundle from "../.output/index.mjs";
import manifest from "../.output/manifest.json";
import { open } from "./database";

/** Every scope the admin's endpoints ask for. */
const SCOPES = [
  ...new Set(manifest.endpoints.flatMap((entry) => entry.scopes)),
];

/** The pictures the store of the tests holds, by the URL each is read at. */
const kept = new Set<string>();

/** A store of the tests: it keeps the URL of each picture, and no file. */
class MemoryPictures implements PictureStore {
  private count = 0;
  async put(folder: string, id: number, file: File) {
    const url = `https://pictures.test/${folder}/${id}-${++this.count}-${file.name}`;
    kept.add(url);
    return url;
  }
  async remove(url: string) {
    kept.delete(url);
  }
}

/** What the channel of the tests lists. */
const feed: FeedVideo[] = [];

class FakeYoutube implements YoutubeProvider {
  async videos() {
    return feed;
  }
}

/** A log that writes nothing, so a run of the tests is quiet. */
class QuietLog implements Log {
  debug() {}
  info() {}
  warn() {}
  error() {}
}

const image = (name = "photo.png") =>
  new File([new Uint8Array([1, 2, 3])], name, { type: "image/png" });

let db: Awaited<ReturnType<typeof open>>;
let api: ReturnType<typeof makeApiary<typeof bundle>>;
let admin: Caller;

/**
 * Calls an endpoint: as the admin of the seeds, as the caller given, or,
 * for null, as a request with no caller.
 */
const call = (
  id: keyof typeof bundle.endpoints,
  raw: Parameters<typeof api.respond>[1] = {},
  caller: Caller | null = admin,
) => api.respond(id, raw, caller ?? undefined);

beforeAll(async () => {
  db = await open();
  api = makeApiary(bundle, { onError: () => {} });
  api.register(
    ConnectionContract,
    class {
      readonly admin = db.connection.admin;
      readonly web = db.connection.web;
    },
  );
  api.register(PicturesContract, MemoryPictures);
  api.register(YoutubeContract, FakeYoutube);
  api.register(LogContract, QuietLog);
  const [user] = await db.owner.users.list();
  admin = { scopes: SCOPES, user: user!.id };
});

afterAll(async () => {
  await api.dispose();
  await db.close();
});

describe("the build", () => {
  it("serves the admin's endpoints and the site's from one source, beside the preset's", () => {
    const routes = manifest.endpoints.map(
      (entry) => `${entry.method} ${entry.route}`,
    );
    expect(routes).toEqual(
      expect.arrayContaining([
        "GET /people",
        "GET /events/held",
        "PATCH /content",
        "PUT /site/about",
        "PUT /settings/appearance",
        "POST /sermons/sync",
        "GET /web/events/{slug}",
        "GET /web/staff",
        "GET /web/page",
        "POST /web/blocks",
        "GET /web/site/about",
        "GET /web/site/connect",
        "GET /web/content/{slug}",
        "GET /users",
        "GET /roles",
      ]),
    );
  });

  it("leaves one contract open: the database, which the server connects to", () => {
    const open = manifest.contracts.filter(
      (key) => !manifest.providers.includes(key),
    );
    expect(open).toEqual(["bbf.connection"]);
    expect(() => makeApiary(bundle).check()).toThrow(UnfilledContractsError);
  });

  it("asks a scope of every endpoint but the site's", () => {
    for (const entry of manifest.endpoints) {
      // What the site reads: the web's own endpoints, and those of the
      // preset over the pages that are on the site.
      expect(entry.scopes.length === 0, entry.route).toBe(
        entry.route.startsWith("/web/") ||
          entry.route.startsWith("/published/"),
      );
    }
  });

  it("marks each upload, for the server to limit its size", () => {
    const uploads = manifest.endpoints
      .filter((entry) => entry.tags.includes("upload"))
      .map((entry) => entry.id);
    expect(uploads.sort()).toEqual([
      "patchEventsByIdImage",
      "patchPeopleByIdAvatar",
    ]);
  });
});

describe("the caller", () => {
  it("answers 401 to a request with none, and 403 to one without the scope", async () => {
    expect((await call("getPeople", {}, null)).status).toBe(401);
    const reader = { scopes: ["people:read"], user: admin.user };
    expect((await call("getPeople", {}, reader)).status).toBe(200);
    expect(
      (await call("deletePeopleById", { path: { id: "1" } }, reader)).status,
    ).toBe(403);
  });

  it("asks none of the site's reads", async () => {
    expect((await call("getWebStaff", {}, null)).status).toBe(200);
  });
});

describe("the people", () => {
  const body = { firstName: "Ada", lastName: "Lovelace", role: "member" };

  it("adds, reads, changes and removes a person", async () => {
    const made = await call("postPeople", { body });
    expect(made.status).toBe(201);
    const { id } = made.body as { id: number };
    expect(made.body).toMatchObject({ name: "Ada Lovelace", role: "member" });

    const read = await call("getPeopleById", { path: { id: String(id) } });
    expect(read.body).toEqual(made.body);

    const changed = await call("putPeopleById", {
      path: { id: String(id) },
      body: { ...body, title: "Analyst" },
    });
    expect(changed.body).toMatchObject({ id, title: "Analyst" });

    expect(
      (await call("deletePeopleById", { path: { id: String(id) } })).status,
    ).toBe(204);
    const gone = await call("getPeopleById", { path: { id: String(id) } });
    expect(gone.status).toBe(404);
    expect(gone.body).toMatchObject({ code: "person_not_found", id });
  });

  it("answers a list asked since the mark it stands at with nothing", async () => {
    const listed = await call("getPeople", { query: { size: "5" } });
    const { since, items, total } = listed.body as {
      since: string;
      items: unknown[];
      total: number;
    };
    expect(items.length).toBeLessThanOrEqual(5);
    expect(total).toBeGreaterThan(0);
    expect((await call("getPeople", { query: { since } })).body).toBeNull();

    await call("postPeople", { body });
    const again = await call("getPeople", { query: { since } });
    expect((again.body as { since: string }).since).not.toBe(since);
  });

  it("keeps a photo, replaces it, and drops it with the person", async () => {
    const made = await call("postPeople", { body });
    const path = { id: String((made.body as { id: number }).id) };

    const first = await call("patchPeopleByIdAvatar", {
      path,
      form: { file: image() },
    });
    const one = (first.body as { photo: string }).photo;
    expect(kept.has(one)).toBe(true);

    const second = await call("patchPeopleByIdAvatar", {
      path,
      form: { file: image() },
    });
    const two = (second.body as { photo: string }).photo;
    expect(kept.has(one)).toBe(false);
    expect(kept.has(two)).toBe(true);

    await call("deletePeopleById", { path });
    expect(kept.has(two)).toBe(false);
  });

  it("refuses a file that is no picture", async () => {
    const refused = await call("patchPeopleByIdAvatar", {
      path: { id: "1" },
      form: { file: new File(["text"], "notes.txt", { type: "text/plain" }) },
    });
    expect(refused.status).toBe(400);
    expect(refused.body).toMatchObject({ code: "invalid_input" });
  });
});

describe("the events", () => {
  const body = {
    slug: "harvest-dinner",
    title: "Harvest Dinner",
    date: "2026-11-21",
    start: "18:00",
  };

  it("adds an event, lists it among those held, and reads it as the site does", async () => {
    const made = await call("postEvents", { body });
    expect(made.status).toBe(201);
    const { id } = made.body as { id: number };

    const held = await call("getEventsHeld", {
      query: { from: "2026-11-01", to: "2026-11-30" },
    });
    expect((held.body as { id: number }[]).map((event) => event.id)).toContain(
      id,
    );

    const shown = await call(
      "getWebEventsBySlug",
      { path: { slug: body.slug } },
      null,
    );
    expect(shown.body).toMatchObject({ slug: body.slug, title: body.title });

    expect(
      (await call("deleteEventsById", { path: { id: String(id) } })).status,
    ).toBe(204);
    expect(
      (await call("getEventsById", { path: { id: String(id) } })).body,
    ).toMatchObject({ code: "event_not_found" });
  });
});

describe("the content", () => {
  const document = { kind: "document", slug: "beliefs", title: "Beliefs" };

  it("makes a folder and a document in it, by their path", async () => {
    const folder = await call("postContent", {
      body: { kind: "folder", name: "Notes" },
    });
    expect(folder.status).toBe(201);

    const made = await call("postContent", {
      query: { path: "Notes" },
      body: document,
    });
    expect(made.body).toMatchObject({ slug: "beliefs" });

    const read = await call("getContent", { query: { path: "Notes" } });
    expect(read.body).toMatchObject({
      kind: "folder",
      folder: { name: "Notes" },
      files: [{ slug: "beliefs" }],
    });

    const file = await call("getContent", { query: { path: "Notes/beliefs" } });
    expect(file.body).toMatchObject({
      kind: "document",
      record: { slug: "beliefs" },
    });
  });

  it("answers what the content refuses with the error of each", async () => {
    const taken = await call("postContent", {
      query: { path: "Notes" },
      body: document,
    });
    expect(taken.body).toMatchObject({ status: 409, code: "name_taken" });

    const full = await call("deleteContent", { query: { path: "Notes" } });
    expect(full.body).toMatchObject({ status: 409, code: "folder_not_empty" });

    const nowhere = await call("getContent", { query: { path: "Nowhere" } });
    expect(nowhere.body).toMatchObject({
      status: 404,
      code: "content_not_found",
    });

    const written = await call("patchContent", {
      query: { path: "Notes" },
      body: { body: { type: "root", children: [] } },
    });
    expect(written.body).toMatchObject({ status: 409, code: "not_a_document" });

    const bad = await call("getContent", { query: { path: "a/../b" } });
    expect(bad.status).toBe(400);
  });

  it("moves a document to the top, renames it, and removes what is left", async () => {
    const moved = await call("patchContent", {
      query: { path: "Notes/beliefs" },
      body: { parent: [] },
    });
    expect(moved.status).toBe(200);

    const renamed = await call("putContent", {
      query: { path: "beliefs" },
      body: { slug: "what-we-believe", title: "What We Believe" },
    });
    expect(renamed.body).toMatchObject({ slug: "what-we-believe" });

    const mismatched = await call("putContent", {
      query: { path: "Notes" },
      body: { slug: "notes", title: "Notes" },
    });
    expect(mismatched.status).toBe(400);

    for (const path of ["what-we-believe", "Notes"]) {
      expect((await call("deleteContent", { query: { path } })).status).toBe(
        204,
      );
    }
  });
});

describe("the pages the site reads", () => {
  it("serves a page written in the admin by its slug alone, wherever it is filed", async () => {
    await call("postContent", { body: { kind: "folder", name: "Filed" } });
    await call("postContent", {
      query: { path: "Filed" },
      body: { kind: "document", slug: "membership", title: "Membership" },
    });

    const read = await call(
      "getWebContentBySlug",
      { path: { slug: "membership" } },
      null,
    );
    expect(read.status).toBe(200);
    expect(read.body).toEqual({
      type: "root",
      data: { matter: { title: "Membership" } },
      children: [],
    });
  });

  it("answers 404 for a slug no page goes by", async () => {
    const missing = await call(
      "getWebContentBySlug",
      { path: { slug: "nowhere" } },
      null,
    );
    expect(missing.status).toBe(404);
    expect(missing.body).toMatchObject({ code: "content_not_found" });
  });
});

describe("the site's own pages", () => {
  it("reads About Us, the connect page, and how the site looks", async () => {
    for (const id of [
      "getSiteAbout",
      "getSiteConnect",
      "getSettingsAppearance",
    ] as const) {
      expect((await call(id)).status, id).toBe(200);
    }
    expect((await call("getWebAppearance", {}, null)).body).toEqual({
      patch: {},
      input: {},
    });
  });

  it("serves each to the site as the document it renders, with no caller asked", async () => {
    const about = await call("getWebSiteAbout", {}, null);
    expect(about.body).toMatchObject({
      type: "root",
      data: { matter: { title: "About Us" } },
    });
    // Every heading has an id, for the page's table of contents.
    expect((about.body as { children: unknown[] }).children[0]).toMatchObject({
      tagName: "h1",
      properties: { id: "our-vision" },
    });

    const connect = await call("getWebSiteConnect", {}, null);
    expect(connect.body).toMatchObject({
      type: "root",
      data: { matter: { title: "Connect", phone: "530-892-0521" } },
    });
  });
});

describe("the sermons", () => {
  it("takes in the recordings the channel lists, once", async () => {
    feed.push({
      video: "abc123",
      title: "The Good Shepherd - Pastor Name",
      description: "John 10.",
      published: "2026-11-22T19:00:00+00:00",
    });
    const synced = await call("postSermonsSync");
    expect(synced.body).toEqual({ found: 1, added: 1 });
    expect((await call("postSermonsSync")).body).toEqual({
      found: 1,
      added: 0,
    });

    const batch = await call("getSermons");
    const [sermon] = (batch.body as { items: { id: number; title: string }[] })
      .items;
    expect(sermon).toMatchObject({ title: "The Good Shepherd" });
    expect(
      (await call("getSermonsById", { path: { id: String(sermon!.id) } }))
        .status,
    ).toBe(200);

    // Taken in published: the site lists it.
    expect((await call("getWebSermons", {}, null)).body).toMatchObject([
      { slug: "the-good-shepherd", speaker: "Pastor Name" },
    ]);
  });
});

describe("the saved views", () => {
  const path = {
    surface: "people",
    id: "0b1f4c4e-6f0a-4d0e-9a57-3f0c1c2d4e5f",
  };

  it("saves a view of the caller's, held to the schema of its list", async () => {
    const saved = await call("putViewsBySurfaceById", {
      path,
      body: { name: "Elders", payload: { pageSize: 10 } },
    });
    expect(saved.status).toBe(200);
    expect(saved.body).toMatchObject({
      id: path.id,
      surface: "people",
      name: "Elders",
      payload: { pageSize: 10, sorting: [], clauses: [] },
    });

    const listed = await call("getViewsBySurface", {
      path: { surface: "people" },
    });
    expect(listed.body).toHaveLength(1);

    const refused = await call("putViewsBySurfaceById", {
      path,
      body: { name: "Elders", payload: { pageSize: -1 } },
    });
    expect(refused.status).toBe(400);

    const unknown = await call("getViewsBySurface", {
      path: { surface: "orders" },
    });
    expect(unknown.status).toBe(400);
  });

  it("asks the scope of the views, and removes a view once", async () => {
    const reader = { scopes: ["views:read"], user: admin.user };
    expect(
      (await call("deleteViewsBySurfaceById", { path }, reader)).status,
    ).toBe(403);
    expect((await call("deleteViewsBySurfaceById", { path })).status).toBe(204);
    expect((await call("deleteViewsBySurfaceById", { path })).status).toBe(404);
  });
});

describe("the pages the site draws", () => {
  interface Entry {
    status: string;
    props: Record<string, unknown> | null;
    error: string | null;
  }

  interface Drawn {
    id: string;
    path: string;
    title: string;
    kind: string;
    regions: Record<string, { id: string; type: string; payload: unknown }[]>;
    entries: Record<string, Record<string, Entry>>;
  }

  const drawn = async (path = "/") => {
    const answer = await call("getWebPage", { query: { path } }, null);
    expect(answer.status).toBe(200);
    return answer.body as Drawn;
  };

  it("serves the home page as the root of the tree, made of the blocks the old page was", async () => {
    const home = await drawn();
    expect(home).toMatchObject({
      path: "/",
      title: "Butte Bible Fellowship – The Church on Pillsbury Road",
      kind: "stack",
    });
    expect(home.regions.main!.map((block) => block.type)).toEqual([
      "hero",
      "prose",
      "events",
      "sermons",
    ]);
    expect(home).not.toHaveProperty("status");
    expect(home).not.toHaveProperty("revision");
  });

  it("answers every block of the page with what its renderer draws, in the one read", async () => {
    const { entries } = await drawn();
    expect(Object.keys(entries)).toEqual(["main"]);
    const main = entries.main!;
    expect(Object.keys(main)).toEqual(["hero", "welcome", "week", "sermons"]);
    for (const entry of Object.values(main)) {
      expect(entry).toMatchObject({ status: "ready", error: null });
    }

    expect(main.hero!.props).toEqual({
      tagline: "Discover God’s",
      taglineHighlight: "Love, Grace & Truth",
      description:
        "Join us in connecting people to the life changing presence of Jesus Christ, and in the pursuit of His character.",
      action: { label: "Learn More", to: "/about-us" },
      media: { src: "/images/church.jpg", alt: "" },
    });

    // What was written, as the tree the site renders, every heading with
    // an id and the site's own blocks kept among its elements.
    const tree = main.welcome!.props!.tree as {
      children: {
        tagName: string;
        properties: Record<string, unknown>;
      }[];
    };
    expect(tree.children[0]).toMatchObject({
      tagName: "h2",
      properties: { id: "welcome-to-butte-bible-fellowship" },
    });
    expect(tree.children.at(-1)).toMatchObject({
      tagName: "div",
      properties: { dataDirective: "invite-grid" },
    });

    // The events of the seeds held in the seven days from today: every
    // weekly one at least, each on its day, with where its page is.
    const week = main.week!.props as {
      heading: string;
      items: { title: string; time: string; link: { to: string } }[];
      action: unknown;
    };
    expect(week.heading).toBe("Happening this week");
    expect(week.action).toEqual({ label: "All events", to: "/events" });
    expect(week.items.length).toBeGreaterThan(0);
    for (const item of week.items) {
      expect(item.time).toMatch(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:00Z$/);
      expect(item.link.to).toMatch(/^\/events\//);
    }
    expect(week.items.map((item) => item.time)).toEqual(
      week.items.map((item) => item.time).toSorted(),
    );

    expect(main.sermons!.props).toMatchObject({
      heading: "Recent sermons",
      action: { label: "See more sermons", to: "/sermons" },
    });
  });

  it("answers 404 for a path no page is on the site at", async () => {
    const missing = await call(
      "getWebPage",
      { query: { path: "/nowhere" } },
      null,
    );
    expect(missing.status).toBe(404);
  });

  it("answers one block on its own, as the admin's builder asks while one is written", async () => {
    const hero = await call(
      "postWebBlocks",
      { body: { type: "hero", payload: { tagline: "Welcome", link: "" } } },
      null,
    );
    expect(hero.status).toBe(200);
    expect(hero.body).toEqual({ props: { tagline: "Welcome" } });

    const prose = await call(
      "postWebBlocks",
      { body: { type: "prose", payload: { body: "<h2>Our Vision</h2>" } } },
      null,
    );
    expect(prose.body).toMatchObject({
      props: {
        tree: {
          type: "root",
          children: [{ tagName: "h2", properties: { id: "our-vision" } }],
        },
      },
    });

    const sermons = await call(
      "postWebBlocks",
      { body: { type: "sermons", payload: {} } },
      null,
    );
    // No words of its own: the sermons alone, as many as its default.
    const { props } = sermons.body as { props: { items: unknown[] } };
    expect(Object.keys(props)).toEqual(["items"]);
    expect(props.items.length).toBeLessThanOrEqual(3);
  });

  it("refuses a block of a type the site has none of, and a payload its type does not read", async () => {
    const unknown = await call(
      "postWebBlocks",
      { body: { type: "carousel", payload: {} } },
      null,
    );
    expect(unknown.status).toBe(400);

    const unread = await call(
      "postWebBlocks",
      { body: { type: "sermons", payload: { limit: 0 } } },
      null,
    );
    expect(unread.status).toBe(400);
  });

  it("holds a write of a page to the kinds and the blocks the site can draw", async () => {
    const { id, regions } = await drawn();
    const write = (body: Record<string, unknown>) =>
      call("putPagesByIdContent", { path: { id }, body });

    const kindless = await write({ kind: "mosaic", config: {}, regions });
    expect(kindless.status).toBe(400);

    const typeless = await write({
      kind: "stack",
      config: {},
      regions: { main: [{ id: "a", type: "carousel", payload: {} }] },
    });
    expect(typeless.status).toBe(400);

    const unread = await write({
      kind: "stack",
      config: {},
      regions: { main: [{ id: "a", type: "hero", payload: {} }] },
    });
    expect(unread.status).toBe(400);

    // Nothing of the three was written.
    expect((await drawn()).regions).toEqual(regions);

    const made = await call("postPages", {
      body: {
        parentId: id,
        slug: "mosaic",
        title: "Mosaic",
        kind: "mosaic",
      },
    });
    expect(made.status).toBe(400);
  });

  it("writes a page of blocks the site has, and marks one it cannot answer without failing the rest", async () => {
    const { id, regions } = await drawn();
    const main = [
      { id: "hero", type: "hero", payload: { tagline: "Come and see" } },
      ...regions.main!.slice(1),
    ];
    const written = await call("putPagesByIdContent", {
      path: { id },
      body: { kind: "stack", config: {}, regions: { main } },
    });
    expect(written.status).toBe(200);
    expect((await drawn()).entries.main!.hero!.props).toEqual({
      tagline: "Come and see",
    });

    // A block stored before the site dropped its type: written past the
    // API, as an older deployment would have left it.
    await db.connection.admin.pages.write.first({
      id,
      revision: null,
      kind: "stack",
      config: {},
      regions: {
        main: [
          { id: "old", type: "carousel", payload: {} },
          ...regions.main!.slice(1),
        ],
      },
    });
    const { entries } = await drawn();
    expect(entries.main!.old).toEqual({
      status: "failed",
      props: null,
      error: "The site has no block of type carousel",
    });
    expect(entries.main!.welcome).toMatchObject({ status: "ready" });

    await call("putPagesByIdContent", {
      path: { id },
      body: { kind: "stack", config: {}, regions },
    });
  });
});

describe("the pages", () => {
  interface Entry {
    id: string;
    slug: string;
    count: number;
  }

  interface Branch {
    folders: Entry[];
    files: Entry[];
    since: string;
  }

  const ids: Record<string, string> = {};

  /** The slugs a search of a branch lists, in the order it lists them. */
  const search = async (body: Record<string, unknown> = {}) => {
    const answer = await call("postPagesSearch", { body });
    expect(answer.status).toBe(200);
    return answer.body as Branch;
  };

  /** The items of a branch, by slug: the home page's is empty. */
  const slugs = async (body?: Record<string, unknown>) =>
    (await search(body)).files.map((page) => page.slug);

  /** The folders of a branch, by slug. */
  const folders = async (body?: Record<string, unknown>) =>
    (await search(body)).folders.map((page) => page.slug);

  // Home holds About, which holds Staff and Beliefs, and Events: About and
  // Staff are published, the rest are drafts.
  beforeAll(async () => {
    const tree = await call("getPages");
    ids.home = (tree.body as { id: string }).id;
    const make = async (parent: string, slug: string, title: string) => {
      const made = await call("postPages", {
        body: { parentId: ids[parent], slug, title, kind: "stack" },
      });
      expect(made.status).toBe(201);
      ids[slug] = (made.body as { id: string }).id;
    };
    await make("home", "about", "About Us");
    await make("home", "events", "Events");
    await make("about", "staff", "Our Staff");
    await make("about", "beliefs", "What We Believe");
    for (const slug of ["about", "staff"]) {
      await call("putPagesByIdPublished", { path: { id: ids[slug]! } });
    }
  });

  it("lists the top as an address reads: the home page and the pages under it as items, and each that holds others as a folder too", async () => {
    const top = await search();
    expect(top).not.toHaveProperty("page");
    expect(top.files).toEqual([
      expect.objectContaining({ id: ids.home, path: "/", slug: "", count: 2 }),
      expect.objectContaining({
        id: ids.about,
        parentId: ids.home,
        slug: "about",
        path: "/about",
        title: "About Us",
        status: "published",
        kind: "stack",
        nav: true,
        position: 0,
        count: 2,
      }),
      expect.objectContaining({ slug: "events", status: "draft", count: 0 }),
    ]);
    // About holds pages, so it is a folder beside its own item. Events
    // holds none, and the home page is no folder: its pages are the top's.
    expect(top.folders).toEqual([
      expect.objectContaining({ id: ids.about, slug: "about", count: 2 }),
    ]);
  });

  it("opens a folder onto the pages under its page, and not the page itself", async () => {
    const about = await search({ path: "/about/" });
    expect(about.files.map((page) => page.slug)).toEqual(["staff", "beliefs"]);
    expect(about.folders).toEqual([]);
  });

  it("finds a page anywhere: a folder leads to it, and only a page found is an item", async () => {
    // Staff is under About: About is not found, and is a folder alone.
    expect(await slugs({ q: "staff" })).toEqual([]);
    expect(await folders({ q: "staff" })).toEqual(["about"]);
    expect(await slugs({ path: "/about", q: "staff" })).toEqual(["staff"]);
    expect(await folders({ q: "stafff" })).toEqual(["about"]);
    // About is found, and holds nothing found: an item, and no folder.
    expect(await slugs({ q: "about us" })).toEqual(["about"]);
    expect(await folders({ q: "about us" })).toEqual([]);
    expect(await slugs({ q: "nothing of the kind" })).toEqual([]);
    expect(await folders({ q: "nothing of the kind" })).toEqual([]);
  });

  it("filters by a clause on a column, and sorts by one", async () => {
    const published = [{ field: "status", operator: "is", value: "published" }];
    expect(await slugs({ filters: published })).toEqual(["", "about"]);
    expect(await folders({ filters: published })).toEqual(["about"]);
    expect(await slugs({ path: "/about", filters: published })).toEqual([
      "staff",
    ]);
    expect(
      await slugs({
        path: "/about",
        filters: [{ field: "title", operator: "starts with", value: "what" }],
      }),
    ).toEqual(["beliefs"]);
    expect(
      await slugs({
        filters: [{ field: "nav", operator: "not", value: true }],
      }),
    ).toEqual([]);
    expect(
      await slugs({
        filters: [
          { field: "updatedAt", operator: "after", value: "2999-01-01" },
        ],
      }),
    ).toEqual([]);
    // The home page is first whatever the order: it is over the rest.
    expect(
      await slugs({ sort: { field: "title", direction: "desc" } }),
    ).toEqual(["", "events", "about"]);
    expect(await slugs({ path: "/about", sort: { field: "slug" } })).toEqual([
      "beliefs",
      "staff",
    ]);
  });

  it("answers a search asked since the mark the pages stand at with nothing, until a page is written", async () => {
    const { since } = await search();
    const still = await call("postPagesSearch", { body: { since } });
    expect(still.status).toBe(200);
    expect(still.body).toBeNull();

    await call("deletePagesByIdPublished", { path: { id: ids.staff! } });
    const moved = await search({ since });
    expect(moved.since).not.toBe(since);
  });

  it("refuses a path no page is at, a column filtered twice by one operator, and a caller without the scope", async () => {
    const nowhere = await call("postPagesSearch", { body: { path: "/nope" } });
    expect(nowhere.status).toBe(404);

    const clause = { field: "title", operator: "contains", value: "a" };
    const twice = await call("postPagesSearch", {
      body: { filters: [clause, { ...clause, value: "b" }] },
    });
    expect(twice.status).toBe(400);
    const unknown = await call("postPagesSearch", {
      body: { filters: [{ field: "title", operator: "before", value: "a" }] },
    });
    expect(unknown.status).toBe(400);

    const writer = { scopes: ["pages:write"], user: admin.user };
    expect((await call("postPagesSearch", {}, writer)).status).toBe(403);
    expect((await call("postPagesSearch", {}, null)).status).toBe(401);
  });
});

describe("the preset", () => {
  it("reads the users of the admin through the database of the API", async () => {
    const users = await call("getUsers");
    expect(users.status).toBe(200);
    expect(users.body).toEqual([
      expect.objectContaining({ id: admin.user, roles: ["admin"] }),
    ]);
  });
});
