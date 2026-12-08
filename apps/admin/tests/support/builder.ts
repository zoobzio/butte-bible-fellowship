/** The home page, whole, as the admin's API answers with it. */
export const HOME_PAGE = {
  id: "0b1f4c4e-6f0a-4d0e-9a57-3f0c1c2d4e5f",
  parentId: null,
  slug: "",
  position: 0,
  path: "/",
  title: "Home",
  description: null,
  nav: true,
  status: "published",
  kind: "stack",
  config: {},
  regions: {
    main: [
      { id: "hero", type: "hero", payload: { tagline: "Discover God’s" } },
      { id: "sermons", type: "sermons", payload: { limit: 3 } },
    ],
  },
  revision: 4,
  createdAt: "2026-10-17T18:00:00.000Z",
  updatedAt: "2026-10-18T09:30:00.000Z",
};

/** The tree of the site of the tests: the home page alone. */
export const TREE = { ...HOME_PAGE, children: [] };

/** What the API answers each block of the tests with. */
export const PROPS: Record<string, unknown> = {
  hero: { tagline: "Discover God’s" },
  sermons: { items: [{ title: "Faith & Works" }] },
};

type Request = { method?: string; body?: Record<string, unknown> };

/**
 * The API of the tests, over one page: the tree, the page whole, what each
 * of its blocks draws, and each write of it, answered with the page as it
 * then is. `refuse` answers the next write of its content as stale.
 */
export const serve = (page: Record<string, unknown> = HOME_PAGE) => {
  let held = { ...page };
  const state = { stale: false };
  const fetch = async (url: string, request: Request = {}) => {
    const method = request.method ?? "GET";
    if (url === "/api/pages") return { ...held, children: [] };
    if (url === "/api/web/blocks") {
      return { props: PROPS[String(request.body?.type)] };
    }
    if (
      url !== `/api/pages/${held.id}` &&
      !url.startsWith(`/api/pages/${held.id}/`)
    ) {
      throw Object.assign(new Error("404"), { status: 404 });
    }
    if (url.endsWith("/content") && state.stale) {
      state.stale = false;
      held = { ...held, revision: 9 };
      throw Object.assign(new Error("409"), {
        status: 409,
        data: { type: "page_stale", status: 409, revision: 9 },
      });
    }
    if (url.endsWith("/content")) {
      const { revision: _, ...content } = request.body ?? {};
      held = { ...held, ...content, revision: Number(held.revision) + 1 };
    }
    if (url.endsWith("/published")) {
      held = { ...held, status: method === "PUT" ? "published" : "draft" };
    }
    return held;
  };
  return { fetch, refuse: () => (state.stale = true), held: () => held };
};
