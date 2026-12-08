import { contract } from "@bbf/database";
import { migrations } from "@bbf/database/migrations";
import { queries } from "@bbf/database/queries";
import { seeds } from "@bbf/database/seeds";
import {
  ARTICLE_MIME,
  aboutBody,
  aboutRecord,
  churchEvent,
  connectBody,
  connectPage,
  connectRecord,
  contentBody,
  contentRecord,
  eventBody,
  eventRecord,
  cardsProps,
  hast,
  heroProps,
  listProps,
  page,
  proseProps,
  sermon,
  sermonBody,
  siteContent,
  personBody,
  staffMember,
  personRecord,
} from "@bbf/schema";
import { makeTestBezoar } from "@bezoar/testing";
import { fuzzystrmatch } from "@electric-sql/pglite/contrib/fuzzystrmatch";
import { pg_trgm } from "@electric-sql/pglite/contrib/pg_trgm";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

import {
  toAboutArguments,
  toConnectArguments,
  toContentArguments,
  toEventArguments,
  toSermonArguments,
  toPersonArguments,
} from "../src/dao";
import {
  toChurchEvent,
  toAboutDocument,
  toAboutRecord,
  toConnectDocument,
  toConnectRecord,
  toContentDocument,
  toContentRecord,
  toEventRecord,
  toEventsProps,
  toHeroProps,
  toProseProps,
  toSermonsProps,
  toSermon,
  toStaffMember,
  toPersonRecord,
} from "../src/dto";

import {
  toAboutBody,
  toAboutForm,
  toConnectBody,
  toConnectForm,
} from "../src/vm";

let db: Awaited<ReturnType<typeof makeTestBezoar<typeof contract>>>;

beforeAll(async () => {
  db = await makeTestBezoar(contract, {
    queries,
    migrations,
    seeds,
    database: { extensions: { fuzzystrmatch, pg_trgm } },
  });
});

afterAll(() => db.close());

describe("the home page", () => {
  const blocks = async () => {
    const home = (await db.pages.published.resolve.first({ path: "/" }))!;
    const { regions } = siteContent.parse({
      kind: home.kind,
      config: home.config,
      regions: home.regions,
    });
    return regions.main!;
  };

  const block = async <T extends string>(type: T) => {
    const found = (await blocks()).find((block) => block.type === type);
    return found as Extract<typeof found, { type: T }> & {};
  };

  it("reads the root of the pages as a stack of blocks the schema accepts", async () => {
    expect((await blocks()).map(({ id, type }) => [id, type])).toEqual([
      ["hero", "hero"],
      ["welcome", "prose"],
      ["week", "events"],
      ["sermons", "sermons"],
    ]);
  });

  it("draws its hero: the heading and its highlight apart, a button, and the site's own picture", async () => {
    const hero = toHeroProps((await block("hero")).payload);
    expect(heroProps.parse(hero)).toEqual(hero);
    expect(hero).toEqual({
      tagline: "Discover God’s",
      taglineHighlight: "Love, Grace & Truth",
      description:
        "Join us in connecting people to the life changing presence of Jesus Christ, and in the pursuit of His character.",
      action: { label: "Learn More", to: "/about-us" },
      media: { src: "/images/church.jpg", alt: "" },
    });
  });

  it("draws what is written on it as the tree it was, its headings with ids and the site's blocks among its elements", async () => {
    const prose = toProseProps((await block("prose")).payload);
    expect(proseProps.parse(prose)).toEqual(prose);
    expect(prose.tree.children[0]).toEqual({
      type: "element",
      tagName: "h2",
      properties: { id: "welcome-to-butte-bible-fellowship" },
      children: [{ type: "text", value: "Welcome to Butte Bible Fellowship" }],
    });
    const grid = prose.tree.children.at(-1);
    expect(grid).toMatchObject({
      tagName: "div",
      properties: { dataDirective: "invite-grid" },
      children: [
        { properties: { dataDirective: "invite-card" } },
        { properties: { dataDirective: "invite-card" } },
        { properties: { dataDirective: "invite-card" } },
      ],
    });
  });

  it("lists the seeded calendar's week from a Sunday, each event on the days it is held", async () => {
    const events = (await db.web.events.weekly()).map(toChurchEvent);
    const week = toEventsProps(
      (await block("events")).payload,
      events,
      "2026-01-04",
    );
    expect(listProps.parse(week)).toEqual(week);
    expect(week).toMatchObject({
      heading: "Happening this week",
      action: { label: "All events", to: "/events" },
    });
    // Each of the seeded events is held once in a week.
    expect(week.items).toHaveLength(events.length);
    expect(week.items[0]).toMatchObject({
      time: expect.stringMatching(/^2026-01-04T\d{2}:\d{2}:00Z$/),
      link: { to: expect.stringMatching(/^\/events\/[a-z0-9-]+$/) },
    });
    const times = week.items.map((item) => item.time!);
    expect(times).toEqual(times.toSorted());
  });

  it("shows no sermons until the admin adds one, under its heading and its link", async () => {
    const { payload } = await block("sermons");
    const latest = toSermonsProps(
      payload,
      (await db.web.sermons.list({ limit: payload.limit })).map(toSermon),
    );
    expect(cardsProps.parse(latest)).toEqual(latest);
    expect(latest).toEqual({
      heading: "Recent sermons",
      items: [],
      action: { label: "See more sermons", to: "/sermons" },
    });
  });
});

describe("the pages with a table of their own", () => {
  it("reads About Us as a document the schema accepts, its headings with ids", async () => {
    const about = toAboutDocument((await db.web.about.fetch.first())!);
    expect(page.parse(about.data.matter)).toEqual(about.data.matter);
    expect(hast.safeParse(about).success).toBe(true);
    expect(about.data.matter).toMatchObject({ title: "About Us" });
    expect(about.children[0]).toMatchObject({
      tagName: "h1",
      properties: { id: "our-vision" },
    });
  });

  it("reads the connect page as a document the schema accepts, how to reach the church in its front matter", async () => {
    const connect = toConnectDocument((await db.web.connect.fetch.first())!);
    expect(connectPage.parse(connect.data.matter)).toEqual(connect.data.matter);
    expect(hast.safeParse(connect).success).toBe(true);
    expect(connect.data.matter).toMatchObject({
      title: "Connect",
      address: "2255 Pillsbury Road, Chico, California 95926",
      phone: "530-892-0521",
    });
    expect(connect.data.matter.hours?.split("\n")).toHaveLength(3);
    // Nothing is written on it until the admin writes it.
    expect(connect.children).toEqual([]);
  });

  it("writes the connect page's metadata from its form, and reads it back as the admin does", async () => {
    const connect = toConnectRecord((await db.admin.connect.fetch.first())!);
    expect(connectRecord.parse(connect)).toEqual(connect);
    await db.admin.connect.update(
      toConnectArguments(
        connectBody.parse(
          toConnectBody({
            ...toConnectForm(connect),
            address: " 1 Main Street, Chico ",
            fax: " ",
          }),
        ),
      ),
    );
    const read = toConnectRecord((await db.admin.connect.fetch.first())!);
    expect(read.address).toBe("1 Main Street, Chico");
    expect(read.fax).toBeUndefined();
    expect(read.phone).toBe(connect.phone);
  });

  it("writes About Us's metadata from its form, and reads it back as the admin does", async () => {
    const about = toAboutRecord((await db.admin.about.fetch.first())!);
    expect(aboutRecord.parse(about)).toEqual(about);
    await db.admin.about.update(
      toAboutArguments(
        aboutBody.parse(
          toAboutBody({ ...toAboutForm(about), description: " " }),
        ),
      ),
    );
    expect(
      toAboutDocument((await db.web.about.fetch.first())!).data.matter,
    ).toEqual({ title: "About Us" });
  });
});

describe("content", () => {
  it("writes a page from its body, and reads it back as the admin and the site do", async () => {
    const body = contentBody.parse({
      slug: "membership",
      title: "Membership",
      description: "How to join.",
    });
    const created = await db.admin.content.create.first(
      toContentArguments(body),
    );
    const id = created!.id;
    const record = toContentRecord(
      (await db.admin.content.fetch.first({ id }))!,
    );
    expect(contentRecord.parse(record)).toEqual(record);
    // The type the database makes a page as is the schema's article.
    expect(record).toMatchObject({
      id,
      mime: ARTICLE_MIME,
      slug: "membership",
      description: "How to join.",
    });
    expect(record.body).toBeUndefined();

    expect(
      toContentDocument(
        (await db.web.content.fetch.first({ slug: "membership" }))!,
      ),
    ).toEqual({
      type: "root",
      data: { matter: { title: "Membership", description: "How to join." } },
      children: [],
    });

    await db.admin.content.update({
      ...toContentArguments(
        contentBody.parse({ ...body, description: undefined }),
      ),
      id,
    });
    expect(
      toContentRecord((await db.admin.content.fetch.first({ id }))!)
        .description,
    ).toBeUndefined();
    await db.admin.content.delete({ id });
  });
});

describe("events", () => {
  const all = {
    size: 100,
    offset: 0,
    tz: "America/Los_Angeles",
    direction: "asc",
  };

  const article = {
    type: "root",
    children: [
      {
        type: "element",
        tagName: "p",
        properties: {},
        children: [{ type: "text", value: "Come early." }],
      },
    ],
  };

  it("reads the seeded calendar as events the schema accepts", async () => {
    const events = (await db.web.events.weekly()).map(toChurchEvent);
    expect(events).toHaveLength(8);
    for (const event of events) {
      expect(churchEvent.safeParse(event).success).toBe(true);
    }
    expect(events.find((event) => event.slug === "worship-service")).toEqual({
      slug: "worship-service",
      title: "Worship Service",
      summary: "We gather on Sunday morning to worship God together.",
      day: "sunday",
      start: "10:00",
      end: "11:30",
    });
    expect(
      events.find((event) => event.slug === "stamp-ministry"),
    ).toMatchObject({ day: "tuesday", weeks: [1, 3] });
  });

  it("reads a seeded event's own page, its body as the tree", async () => {
    const row = await db.web.events.fetch.first({ slug: "prayer-meeting" });
    const event = toChurchEvent(row!);
    expect(event.body).toMatchObject({
      type: "root",
      children: [
        expect.objectContaining({ type: "element", tagName: "p" }),
        expect.objectContaining({ type: "element", tagName: "p" }),
      ],
    });
    expect(event.day).toBe("thursday");
    expect(churchEvent.safeParse(event).success).toBe(true);
  });

  it("writes a one-off from its body, and reads it back as upcoming", async () => {
    const body = eventBody.parse({
      slug: "christmas-eve",
      title: "Christmas Eve Service",
      summary: "A candlelight service.",
      date: "2026-12-24",
      start: "18:00",
      end: "19:30",
    });
    const created = await db.admin.events.create.first(toEventArguments(body));
    const id = created!.id;
    await db.admin.events.body({ id, body: article });

    const record = toEventRecord((await db.admin.events.fetch.first({ id }))!);
    expect(record).toMatchObject({
      id,
      slug: "christmas-eve",
      body: article,
      date: "2026-12-24",
      day: "thursday",
      recurring: false,
      start: "18:00",
      end: "19:30",
    });
    expect(eventRecord.safeParse(record).success).toBe(true);
    expect(
      (await db.admin.events.list(all)).map(toEventRecord).map((e) => e.slug),
    ).toContain("christmas-eve");
    const upcoming = await db.web.events.upcoming({ from: "2026-12-01" });
    expect(upcoming.map(toChurchEvent)).toEqual([
      {
        slug: "christmas-eve",
        title: "Christmas Eve Service",
        summary: "A candlelight service.",
        date: "2026-12-24",
        start: "18:00",
        end: "19:30",
      },
    ]);

    const page = await db.web.events.fetch.first({ slug: "christmas-eve" });
    expect(toChurchEvent(page!)).toEqual({
      ...toChurchEvent(upcoming[0]!),
      body: article,
    });

    const weekly = eventBody.parse({
      slug: "christmas-eve",
      title: "Advent Evening",
      date: "2026-12-02",
      recurring: true,
      weeks: [1, 2, 3, 4],
      start: "18:00",
    });
    await db.admin.events.update({ ...toEventArguments(weekly), id });
    const found = await db.web.events.fetch.first({ slug: "christmas-eve" });
    // The details are replaced; what is written about it stays.
    expect(toChurchEvent(found!)).toEqual({
      slug: "christmas-eve",
      title: "Advent Evening",
      body: article,
      day: "wednesday",
      weeks: [1, 2, 3, 4],
      start: "18:00",
    });
    expect(await db.web.events.upcoming({ from: "2026-12-01" })).toEqual([]);

    expect(await db.admin.events.delete({ id })).toBe(1);
  });

  it("carries no status: an event written is on the site", async () => {
    const body = eventBody.parse({
      slug: "choir",
      title: "Choir Practice",
      date: "2026-01-05",
      recurring: true,
      start: "19:00",
    });
    const created = await db.admin.events.create.first(toEventArguments(body));
    expect(
      (await db.web.events.weekly()).map(toChurchEvent).map((e) => e.slug),
    ).toContain("choir");
    expect(await db.admin.events.delete({ id: created!.id })).toBe(1);
  });
});

describe("people", () => {
  const bio = {
    type: "root",
    children: [
      {
        type: "element",
        tagName: "p",
        properties: {},
        children: [
          { type: "text", value: "Serving " },
          {
            type: "element",
            tagName: "strong",
            properties: {},
            children: [{ type: "text", value: "since 2010" }],
          },
          { type: "text", value: "." },
        ],
      },
    ],
  };

  it("writes a person from their body, and reads them back as listed", async () => {
    const body = personBody.parse({
      firstName: "Pastor",
      lastName: "Name",
      role: "pastor",
      summary: "Serving since 2010.",
      phone: "530-555-0100",
    });
    const created = await db.admin.people.create.first(toPersonArguments(body));
    const id = created!.id;
    await db.admin.people.bio({ id, bio });

    expect(await db.admin.people.fetch.first({ id })).toMatchObject({ bio });

    const record = toPersonRecord((await db.admin.people.fetch.first({ id }))!);
    expect(record).toMatchObject({
      id,
      name: "Pastor Name",
      role: "pastor",
      bio,
    });
    expect(personRecord.safeParse(record).success).toBe(true);
    const [first] = (await db.web.staff.list()).map(toStaffMember);
    expect(first).toEqual({
      id,
      name: "Pastor Name",
      role: "pastor",
      summary: "Serving since 2010.",
      bio,
      phone: "530-555-0100",
    });
    expect(staffMember.safeParse(first).success).toBe(true);

    const row = await db.admin.people.fetch.first({ id });
    expect(toStaffMember(row!)).toEqual(first);

    expect(await db.admin.people.delete({ id })).toBe(1);
  });

  it("writes someone who serves, whom the site lists, and the admin does", async () => {
    const body = personBody.parse({
      firstName: "Office",
      lastName: "Name",
      role: "staff",
    });
    const created = await db.admin.people.create.first(toPersonArguments(body));
    expect(
      (await db.web.staff.list()).map(toStaffMember).map((m) => m.name),
    ).toContain("Office Name");
    expect(
      (
        await db.admin.people.list({
          size: 25,
          offset: 0,
          tz: "America/Los_Angeles",
          sort: "role",
          direction: "asc",
        })
      )
        .map(toPersonRecord)
        .map((m) => m.name),
    ).toContain("Office Name");
    expect(await db.admin.people.delete({ id: created!.id })).toBe(1);
  });
  it("writes a member the admin lists, and the site does not", async () => {
    const body = personBody.parse({
      firstName: "Pew",
      lastName: "Abbott",
      role: "member",
      address: "123 Main St",
      birthday: "1980-04-12",
    });
    const created = await db.admin.people.create.first(toPersonArguments(body));
    const id = created!.id;
    const record = toPersonRecord((await db.admin.people.fetch.first({ id }))!);
    expect(record).toMatchObject({ ...body, id, name: "Pew Abbott" });
    expect(personRecord.safeParse(record).success).toBe(true);
    expect(
      (await db.web.staff.list()).map(toStaffMember).map((m) => m.name),
    ).not.toContain("Pew Abbott");
    expect(await db.admin.people.delete({ id })).toBe(1);
  });
});

describe("sermons", () => {
  it("writes a sermon from its body, and reads it back as served", async () => {
    const body = sermonBody.parse({
      slug: "faith-and-works",
      title: "Faith & Works",
      speaker: "Pastor Name",
      summary: "James 2, and what faith does.",
      body: "What **faith** does.",
      video: "abc123",
      date: "2026-10-04",
      status: "published",
    });
    const created = await db.admin.sermons.create.first(
      toSermonArguments(body),
    );
    const id = created!.id;

    expect(await db.admin.sermons.fetch.first({ id })).toMatchObject({
      body: "What **faith** does.",
    });
    const [listed] = (await db.web.sermons.list({ limit: 3 })).map(toSermon);
    expect(listed).toEqual({
      slug: "faith-and-works",
      title: "Faith & Works",
      speaker: "Pastor Name",
      summary: "James 2, and what faith does.",
      video: "abc123",
      date: "2026-10-04",
    });
    expect(sermon.safeParse(listed).success).toBe(true);

    const page = await db.web.sermons.fetch.first({ slug: "faith-and-works" });
    expect(toSermon(page!)).toEqual({
      ...listed,
      body: {
        type: "root",
        children: [
          {
            type: "element",
            tagName: "p",
            properties: {},
            children: [
              { type: "text", value: "What " },
              {
                type: "element",
                tagName: "strong",
                properties: {},
                children: [{ type: "text", value: "faith" }],
              },
              { type: "text", value: " does." },
            ],
          },
        ],
      },
    });
    const row = await db.admin.sermons.fetch.first({ id });
    expect(toSermon(row!)).toEqual(toSermon(page!));

    const unrecorded = sermonBody.parse({
      slug: "faith-and-works",
      title: "Faith and Works",
      date: "2026-10-11",
      status: "published",
    });
    await db.admin.sermons.update({ ...toSermonArguments(unrecorded), id });
    const found = await db.web.sermons.fetch.first({ slug: "faith-and-works" });
    expect(toSermon(found!)).toEqual({
      slug: "faith-and-works",
      title: "Faith and Works",
      date: "2026-10-11",
    });

    expect(await db.admin.sermons.delete({ id })).toBe(1);
  });

  it("writes a sermon with no status as published, which the site lists, and a draft it does not", async () => {
    const body = { slug: "written", title: "Written", date: "2026-10-04" };
    const published = await db.admin.sermons.create.first(
      toSermonArguments(sermonBody.parse(body)),
    );
    expect(
      (await db.web.sermons.list({ limit: 3 })).map((row) => row.slug),
    ).toEqual(["written"]);

    const draft = await db.admin.sermons.create.first(
      toSermonArguments(
        sermonBody.parse({ ...body, slug: "draft", status: "draft" }),
      ),
    );
    expect(
      (await db.web.sermons.list({ limit: 3 })).map((row) => row.slug),
    ).toEqual(["written"]);
    expect(await db.web.sermons.fetch.first({ slug: "draft" })).toBeNull();

    for (const row of [published!, draft!]) {
      expect(await db.admin.sermons.delete({ id: row.id })).toBe(1);
    }
  });
});
