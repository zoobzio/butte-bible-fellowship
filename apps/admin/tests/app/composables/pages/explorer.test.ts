import { describe, expect, it, vi } from "vitest";

import { withSetup } from "@bbf/nuxt/testing/mount";
import {
  ABOUT_ENTRY,
  BRANCHES,
  EVENTS_ENTRY,
  HOME_ENTRY,
  STAFF_ENTRY,
} from "#test/support/pages";
import {
  usePagesExplorer,
  usePagesFetch,
  usePagesRefresh,
  usePagesRequest,
} from "~/composables/pages/explorer";

type Request = { method?: string; body?: { path?: string } };

/** Nothing sorted, nothing searched for. */
const PLAIN = {
  sortField: null,
  sortDirection: "asc" as const,
  query: "",
  filters: [],
};

/** The API of the tests: each search answered with the branch it asks for. */
const serve = () => {
  const fetch = vi.fn(
    async (_url: string, request: Request) =>
      BRANCHES[request.body?.path ?? "/"] ?? null,
  );
  vi.stubGlobal("$fetch", fetch);
  return fetch;
};

/** What each search was sent as: its address, its method and its body. */
const asked = (fetch: ReturnType<typeof serve>) =>
  fetch.mock.calls.map(([url, request]) => [url, request.method, request.body]);

describe("usePagesFetch", () => {
  it("asks for a branch by the address of its page, as a search, and lists the pages under it", async () => {
    const fetch = serve();
    const branch = await usePagesFetch()(
      { path: ["about"], ...PLAIN, sortField: "title" },
      undefined as never,
    );
    expect(asked(fetch)).toEqual([
      [
        "/api/pages/search",
        "POST",
        { path: "/about", sort: { field: "title", direction: "asc" } },
      ],
    ]);
    expect(branch).toEqual({ folders: [], files: [STAFF_ENTRY], since: "4:1" });
  });

  it("reads the top of the tree at the home page's address: the home page an item beside the pages under it, and a folder for each that holds others", async () => {
    const fetch = serve();
    const top = await usePagesFetch()(
      { path: [], ...PLAIN, query: "staff" },
      undefined as never,
    );
    expect(asked(fetch)).toEqual([
      ["/api/pages/search", "POST", { path: "/", q: "staff" }],
    ]);
    expect(top.files).toEqual([HOME_ENTRY, ABOUT_ENTRY, EVENTS_ENTRY]);
    expect(top.folders).toEqual([
      { key: "about", label: "about", count: 1, values: ABOUT_ENTRY },
    ]);
  });
});

describe("usePagesRefresh", () => {
  const poll = () =>
    usePagesRefresh()({ path: [], ...PLAIN, since: "4:1" }, undefined as never);

  it("asks for a branch with the mark it was last read at, and hands back nothing where the API answers null", async () => {
    const fetch = vi.fn(async () => null);
    vi.stubGlobal("$fetch", fetch);
    expect(await poll()).toBe(null);
    expect(fetch.mock.calls).toEqual([
      [
        "/api/pages/search",
        expect.objectContaining({
          method: "POST",
          body: { path: "/", since: "4:1" },
        }),
      ],
    ]);
  });

  it("hands back the branch as it now is where a page was written since", async () => {
    vi.stubGlobal(
      "$fetch",
      vi.fn(async () => ({ ...BRANCHES["/"], since: "5:2" })),
    );
    expect(await poll()).toMatchObject({
      files: [HOME_ENTRY, ABOUT_ENTRY, EVENTS_ENTRY],
      since: "5:2",
    });
  });
});

describe("usePagesExplorer", () => {
  it("starts with no folder open, and loads the top: the home page and the pages under it as items, and a folder beside the one that holds others", async () => {
    const fetch = serve();
    const explorer = withSetup(usePagesExplorer).result;
    expect(explorer.expanded).toEqual([]);

    await withSetup(() => usePagesRequest(explorer)).result;
    expect(asked(fetch).map(([, , body]) => body)).toEqual([{ path: "/" }]);
    expect(explorer.nodes.map((node) => [node.kind, node.label])).toEqual([
      ["folder", "about"],
      ["file", "Home"],
      ["file", "About Us"],
      ["file", "Events"],
    ]);
  });

  it("opens a folder onto the pages under its page, asked for by its address", async () => {
    const fetch = serve();
    const explorer = withSetup(usePagesExplorer).result;
    await withSetup(() => usePagesRequest(explorer)).result;
    fetch.mockClear();

    await explorer.expand("about");
    expect(asked(fetch).map(([, , body]) => body)).toEqual([
      { path: "/about" },
    ]);
    expect(explorer.branch("about")?.files).toEqual([STAFF_ENTRY]);
  });

  it("asks for every branch in view again as it is sorted, by the column and the way", async () => {
    const fetch = serve();
    const explorer = withSetup(usePagesExplorer).result;
    await withSetup(() => usePagesRequest(explorer)).result;
    fetch.mockClear();

    await explorer.sortBy("title");
    expect(asked(fetch).map(([, , body]) => body)).toEqual(
      expect.arrayContaining([
        { path: "/", sort: { field: "title", direction: "asc" } },
      ]),
    );
  });

  it("links each page to the editor of what it is made of, a folder to nothing, and offers no action of its own", async () => {
    serve();
    const explorer = withSetup(usePagesExplorer).result;
    await withSetup(() => usePagesRequest(explorer)).result;
    expect(explorer.actions).toEqual([]);
    expect(explorer.nodes.map((node) => [node.kind, node.link])).toEqual([
      ["folder", undefined],
      ["file", { to: `/pages/${HOME_ENTRY.id}` }],
      ["file", { to: `/pages/${ABOUT_ENTRY.id}` }],
      ["file", { to: `/pages/${EVENTS_ENTRY.id}` }],
    ]);
  });
});
