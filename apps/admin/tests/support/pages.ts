import type { PageBranch, PageEntry } from "@bbf/schema/types";

/** A page as the admin lists it, over what every one of the tests shares. */
const entry = (
  page: Partial<PageEntry> & Pick<PageEntry, "id">,
): PageEntry => ({
  parentId: HOME_ID,
  slug: "",
  position: 0,
  path: "/",
  title: "Home",
  description: null,
  nav: true,
  status: "published",
  kind: "stack",
  count: 0,
  createdAt: "2026-10-17T18:00:00.000Z",
  updatedAt: "2026-10-18T09:30:00.000Z",
  ...page,
});

const HOME_ID = "0b1f4c4e-6f0a-4d0e-9a57-3f0c1c2d4e5f";

const ABOUT_ID = "7c9e6679-7425-40de-944b-e07fc1f90ae7";

/** The home page: About Us and Events are under it. */
export const HOME_ENTRY = entry({ id: HOME_ID, parentId: null, count: 2 });

/** About Us, published: Staff is under it. */
export const ABOUT_ENTRY = entry({
  id: ABOUT_ID,
  slug: "about",
  path: "/about",
  title: "About Us",
  count: 1,
});

/** Events, a draft that holds no page. */
export const EVENTS_ENTRY = entry({
  id: "3f2504e0-4f89-41d3-9a0c-0305e82c3301",
  slug: "events",
  position: 1,
  path: "/events",
  title: "Events",
  status: "draft",
});

/** Staff, under About Us. */
export const STAFF_ENTRY = entry({
  id: "9b2d7c1e-5a34-4f6b-8c1d-2e3f4a5b6c7d",
  parentId: ABOUT_ID,
  slug: "staff",
  path: "/about/staff",
  title: "Our Staff",
  nav: false,
});

/**
 * The branches of the site of the tests, each by its address: the top
 * holds the home page and the pages under it, About Us a folder too.
 */
export const BRANCHES: Record<string, PageBranch> = {
  "/": {
    folders: [ABOUT_ENTRY],
    files: [HOME_ENTRY, ABOUT_ENTRY, EVENTS_ENTRY],
    since: "4:1",
  },
  "/about": { folders: [], files: [STAFF_ENTRY], since: "4:1" },
};

/** A page as the tree of the pages service holds it, over its entry. */
const node = (entry: PageEntry, children: object[] = []) => {
  const { count: _, ...placed } = entry;
  return { ...placed, revision: 1, children };
};

/** The tree of the site of the tests, whole: Staff under About Us, and Events beside it. */
export const SITE_TREE = node(HOME_ENTRY, [
  node(ABOUT_ENTRY, [node(STAFF_ENTRY)]),
  node(EVENTS_ENTRY),
]);
