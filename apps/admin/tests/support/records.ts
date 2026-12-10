import type {
  AboutRecord,
  AppearanceRecord,
  ConnectRecord,
  ContentRecord,
  EventRecord,
  FolderRecord,
  PersonRecord,
  SermonRecord,
} from "@bbf/schema/types";

export const BIO = {
  type: "root" as const,
  children: [
    {
      type: "element" as const,
      tagName: "p",
      properties: {},
      children: [{ type: "text" as const, value: "Has served since 2010." }],
    },
  ],
};

export const PERSON: PersonRecord = {
  id: 1,
  firstName: "Jane",
  lastName: "Doe",
  name: "Jane Doe",
  role: "elder",
  summary: "Has served since 2010.",
  bio: BIO,
  email: "jane@example.com",
  createdAt: "2026-10-17T18:00:00.000Z",
  updatedAt: "2026-10-18T09:30:00.000Z",
};

export const WORSHIP: EventRecord = {
  id: 3,
  slug: "worship-service",
  title: "Worship Service",
  summary: "We gather on Sunday morning.",
  body: BIO,
  date: "2026-01-04",
  day: "sunday",
  recurring: true,
  weeks: [1, 3],
  start: "10:00",
  end: "11:30",
  createdAt: "2026-10-17T18:00:00.000Z",
  updatedAt: "2026-10-18T09:30:00.000Z",
};

export const DINNER: EventRecord = {
  id: 4,
  slug: "harvest-dinner",
  title: "Harvest Dinner",
  date: "2026-10-24",
  day: "saturday",
  recurring: false,
  start: "17:30",
  createdAt: "2026-10-17T18:00:00.000Z",
  updatedAt: "2026-10-17T18:00:00.000Z",
};

export const HOME: ContentRecord = {
  id: 5,
  mime: "application/vnd.bbf.article+json",
  slug: "index",
  title: "Butte Bible Fellowship",
  description: "A local church in Chico.",
  body: BIO,
  size: 2048,
  createdAt: "2026-10-17T18:00:00.000Z",
  updatedAt: "2026-10-18T09:30:00.000Z",
};

export const ABOUT: ContentRecord = {
  id: 6,
  mime: "application/vnd.bbf.article+json",
  slug: "about-us",
  title: "About Us",
  size: 0,
  createdAt: "2026-10-17T18:00:00.000Z",
  updatedAt: "2026-10-17T18:00:00.000Z",
};

/** A file of the content: a PDF, as it was uploaded. */
export const BULLETIN: ContentRecord = {
  id: 7,
  mime: "application/pdf",
  slug: "Bulletin 2026-12-06.pdf",
  title: "Bulletin 2026-12-06.pdf",
  size: 1536,
  url: "https://files.test/content/Bulletin-x7Yq.pdf",
  createdAt: "2026-12-06T18:00:00.000Z",
  updatedAt: "2026-12-06T18:00:00.000Z",
};

/** A file the browser can show as a picture. */
export const LOGO: ContentRecord = {
  id: 8,
  mime: "image/png",
  slug: "logo.png",
  title: "logo.png",
  description: "The church's mark.",
  size: 4096,
  url: "https://files.test/content/logo-k2Lm.png",
  createdAt: "2026-12-06T18:00:00.000Z",
  updatedAt: "2026-12-06T18:00:00.000Z",
};

/** A file the browser has no way to show. */
export const ARCHIVE: ContentRecord = {
  id: 9,
  mime: "application/zip",
  slug: "photos.zip",
  title: "photos.zip",
  size: 3 * 1024 * 1024,
  url: "https://files.test/content/photos-p9Qr.zip",
  createdAt: "2026-12-06T18:00:00.000Z",
  updatedAt: "2026-12-06T18:00:00.000Z",
};

/** A folder at the top of the content, which holds the one inside it. */
export const NOTES: FolderRecord = {
  id: 2,
  name: "Sermon notes",
  count: 1,
  size: 4096,
  createdAt: "2026-10-17T18:00:00.000Z",
  updatedAt: "2026-10-18T09:30:00.000Z",
};

/** A folder of the site's own assets, at the top, which is built in. */
export const ASSETS: FolderRecord = {
  id: -1,
  name: "images",
  count: 1,
  locked: true,
  size: 3000,
  createdAt: "2026-12-01T18:00:00.000Z",
  updatedAt: "2026-12-01T18:00:00.000Z",
};

/** One of the site's own assets: a picture, read at its path on the site. */
export const CHURCH: ContentRecord = {
  id: -1,
  folder: -1,
  mime: "image/jpeg",
  slug: "church.jpg",
  title: "church.jpg",
  size: 3000,
  url: "/images/church.jpg",
  locked: true,
  createdAt: "2026-12-01T18:00:00.000Z",
  updatedAt: "2026-12-01T18:00:00.000Z",
};

/** One of the site's own assets that stands at the top, in no folder. */
export const FAVICON: ContentRecord = {
  id: -2,
  mime: "image/x-icon",
  slug: "favicon.ico",
  title: "favicon.ico",
  size: 50,
  url: "/favicon.ico",
  locked: true,
  createdAt: "2026-12-01T18:00:00.000Z",
  updatedAt: "2026-12-01T18:00:00.000Z",
};

/** A folder inside it, which holds nothing. */
export const ROMANS: FolderRecord = {
  id: 3,
  parent: 2,
  name: "Romans",
  count: 0,
  size: 0,
  createdAt: "2026-10-17T18:00:00.000Z",
  updatedAt: "2026-10-17T18:00:00.000Z",
};

/** The site's About Us page, as the page that edits it reads it. */
export const ABOUT_PAGE: AboutRecord = {
  title: "About Us",
  description: "A clean canvas.",
  body: BIO,
  updatedAt: "2026-10-18T09:30:00.000Z",
};

/** The site's connect page, as the page that edits it reads it. */
export const CONNECT_PAGE: ConnectRecord = {
  title: "Connect",
  description: "We’d love to meet you.",
  address: "2255 Pillsbury Road, Chico, California 95926",
  phone: "530-892-0521",
  fax: "530-898-1851",
  email: "office@bbfchurchchico.org",
  hours: "Tuesday–Thursday: 9am–4pm\nFriday: 9am–noon",
  body: BIO,
  updatedAt: "2026-10-18T09:30:00.000Z",
};

/** How the site looks with nothing set over its theme: the row as it is made. */
export const APPEARANCE: AppearanceRecord = {
  seeds: {},
  input: {},
  updatedAt: "2026-11-19T18:00:00.000Z",
};

/** How the site looks with a color and two modifiers set over its theme. */
export const APPEARANCE_SET: AppearanceRecord = {
  seeds: { primary: "#7c3aed" },
  input: { color: "dark", text: "lg" },
  updatedAt: "2026-11-19T18:00:00.000Z",
};

/** A sermon on the site, and one synced from YouTube and not yet on it. */
export const FAITH: SermonRecord = {
  id: 12,
  slug: "faith-and-works",
  title: "Faith & Works",
  speaker: "Pastor Name",
  video: "dQw4w9WgXcQ",
  date: "2026-10-04",
  status: "published",
  createdAt: "2026-10-17T18:00:00.000Z",
  updatedAt: "2026-10-18T09:30:00.000Z",
};

export const GRACE: SermonRecord = {
  id: 13,
  slug: "grace",
  title: "Grace",
  video: "a_b-c123456",
  date: "2026-10-11",
  status: "draft",
  createdAt: "2026-10-17T18:00:00.000Z",
  updatedAt: "2026-10-18T09:30:00.000Z",
};

/** A sermon preached the month before, with no recording. */
export const HOPE: SermonRecord = {
  id: 9,
  slug: "hope",
  title: "Hope",
  date: "2026-09-27",
  status: "archived",
  createdAt: "2026-10-17T18:00:00.000Z",
  updatedAt: "2026-10-18T09:30:00.000Z",
};
