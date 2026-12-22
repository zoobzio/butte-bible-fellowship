/** The home page as the API answers with it: a hero and the week's events. */
export const HOME = {
  id: "0b1f4c4e-6f0a-4d0e-9a57-3f0c1c2d4e5f",
  parentId: null,
  slug: "",
  position: 0,
  path: "/",
  nav: true,
  updatedAt: "2026-10-18T09:30:00.000Z",
  title: "Butte Bible Fellowship",
  description: "A local church in Chico.",
  kind: "stack",
  config: {},
  regions: {
    main: [
      {
        id: "hero",
        type: "hero",
        payload: {
          body: "<h1>Discover God’s <em>Love, Grace &amp; Truth</em></h1>",
          action: { label: "Learn More", to: "/about-us" },
        },
      },
      { id: "week", type: "events", payload: { heading: "This week" } },
    ],
  },
};

/** The events the API lists for the site: one, held once. */
export const EVENTS = [
  { slug: "worship", title: "Worship", date: "2026-10-18", start: "10:30" },
];

/** The API of the tests: the page at any path, and the events. */
export const serve =
  (page: unknown = HOME) =>
  async (url: string) => {
    if (url === "/api/published/page") return page;
    if (url === "/api/web/events") return EVENTS;
    throw Object.assign(new Error("404"), { status: 404 });
  };
