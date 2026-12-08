import type { DrawnPage } from "@bbf/schema/types";

/** The home page as the API answers with it: a hero and a list, each answered. */
export const HOME: DrawnPage = {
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
      { id: "hero", type: "hero", payload: { tagline: "Discover God’s" } },
      { id: "week", type: "events", payload: { heading: "This week" } },
    ],
  },
  entries: {
    main: {
      hero: {
        status: "ready",
        props: {
          tagline: "Discover God’s",
          taglineHighlight: "Love, Grace & Truth",
          action: { label: "Learn More", to: "/about-us" },
        },
        error: null,
      },
      week: {
        status: "ready",
        props: {
          heading: "This week",
          items: [
            {
              key: "2026-10-18:/events/worship",
              title: "Worship",
              time: "2026-10-18T10:30:00Z",
              link: { to: "/events/worship" },
            },
          ],
        },
        error: null,
      },
    },
  },
};
