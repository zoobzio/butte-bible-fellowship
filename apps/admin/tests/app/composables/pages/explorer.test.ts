import { describe, expect, it, vi } from "vitest";

import { withSetup } from "@bbf/nuxt/testing/mount";
import {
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
import { HOME_ID } from "~/constants/pages";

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
      { path: ["/", "about"], ...PLAIN, sortField: "title" },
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

  it("reads the top of the tree from the home page's own branch, as the home page alone", async () => {
    const fetch = serve();
    const top = await usePagesFetch()(
      { path: [], ...PLAIN, query: "staff" },
      undefined as never,
    );
    expect(asked(fetch)).toEqual([
      ["/api/pages/search", "POST", { path: "/", q: "staff" }],
    ]);
    expect(top.files).toEqual([]);
    expect(top.folders).toEqual([
      { key: "/", label: "Home", count: 2, values: HOME_ENTRY },
    ]);
  });

  it("holds nothing at a path that names no page, and asks for nothing", async () => {
    const fetch = serve();
    expect(
      await usePagesFetch()({ path: ["about"], ...PLAIN }, undefined as never),
    ).toEqual({ folders: [], files: [] });
    expect(fetch).not.toHaveBeenCalled();
  });
});

describe("usePagesRefresh", () => {
  const poll = () =>
    usePagesRefresh()(
      { path: ["/"], ...PLAIN, since: "4:1" },
      undefined as never,
    );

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
      files: [EVENTS_ENTRY],
      since: "5:2",
    });
  });
});

describe("usePagesExplorer", () => {
  it("starts with the home page open, and loads it and the pages under it", async () => {
    const fetch = serve();
    const explorer = withSetup(usePagesExplorer).result;
    expect(explorer.expanded).toEqual([HOME_ID]);

    await withSetup(() => usePagesRequest(explorer)).result;
    expect(asked(fetch).map(([, , body]) => body)).toEqual([
      { path: "/" },
      { path: "/" },
    ]);
    const [home] = explorer.nodes;
    expect(home).toMatchObject({ kind: "folder", label: "Home" });
    expect(home?.children?.map((node) => [node.kind, node.label])).toEqual([
      ["folder", "About Us"],
      ["file", "Events"],
    ]);
  });

  it("opens a page onto those under it, asked for by its address", async () => {
    const fetch = serve();
    const explorer = withSetup(usePagesExplorer).result;
    await withSetup(() => usePagesRequest(explorer)).result;
    fetch.mockClear();

    await explorer.expand(`${HOME_ID}/about`);
    expect(asked(fetch).map(([, , body]) => body)).toEqual([
      { path: "/about" },
    ]);
    expect(explorer.branch(`${HOME_ID}/about`)?.files).toEqual([STAFF_ENTRY]);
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
});
