import { makeTestBezoar } from "@bezoar/testing";
import { fuzzystrmatch } from "@electric-sql/pglite/contrib/fuzzystrmatch";
import { pg_trgm } from "@electric-sql/pglite/contrib/pg_trgm";
import { ForbiddenQueryError } from "bezoar";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

import { contract } from "../.output/index.mjs";
import { migrations } from "../.output/migrations.mjs";
import { queries } from "../.output/queries.mjs";
import { roles } from "../.output/roles.mjs";
import { seeds } from "../.output/seeds.mjs";

let db: Awaited<ReturnType<typeof makeTestBezoar<typeof contract>>>;

/** The media type of an article, which a document is unless it is a file. */
const ARTICLE = "application/vnd.bbf.article+json";

const refusal = (call: Promise<unknown>): Promise<string> =>
  call.then(
    () => "accepted",
    (error: unknown) => String((error as { cause?: unknown }).cause),
  );

/** The constraint a write was refused over, as the driver's error names it. */
const constraint = (call: Promise<unknown>): Promise<string | undefined> =>
  call.then(
    () => "accepted",
    (error: unknown) =>
      (error as { cause?: { constraint?: string } }).cause?.constraint,
  );

beforeAll(async () => {
  db = await makeTestBezoar(contract, {
    queries,
    migrations,
    seeds,
    database: { extensions: { fuzzystrmatch, pg_trgm } },
  });
});

afterAll(() => db.close());

describe("the build", () => {
  it("carries the preset's users, views and pages migrations, then the site's own: search, people, events, sermons, content, pages, appearance and changes, the home page's move into the pages, the content's files, About Us's move into the pages, and the events page's", () => {
    expect(
      migrations.map((migration) => [
        "source" in migration ? migration.source : undefined,
        migration.name,
      ]),
    ).toEqual([
      ["@zoobzio/database", "users"],
      ["@zoobzio/database", "views"],
      ["@zoobzio/database", "pages"],
      [undefined, "search"],
      [undefined, "people"],
      [undefined, "events"],
      [undefined, "sermons"],
      [undefined, "content"],
      [undefined, "pages"],
      [undefined, "appearance"],
      [undefined, "changes"],
      [undefined, "home_blocks"],
      [undefined, "files"],
      [undefined, "about_blocks"],
      [undefined, "events_page"],
    ]);
  });

  it("carries the people, events, roles and users seeds in order, and none of the content", () => {
    expect(seeds.map((seed) => seed.name)).toEqual([
      "01_people",
      "02_events",
      "03_roles",
      "04_users",
    ]);
  });

  it("reads the statuses content passes through from the schema", () => {
    expect(contract.enums.content_status).toEqual([
      "draft",
      "published",
      "archived",
    ]);
  });

  it("reads the roles of the people from the schema, in the order they are listed, the members last", () => {
    expect(contract.enums).not.toHaveProperty("staff_role");
    expect(contract.enums.person_role).toEqual([
      "pastor",
      "elder",
      "staff",
      "member",
    ]);
  });

  it("keeps the admin's user roles as rows of the preset, and no type of its own", () => {
    expect(contract.enums).not.toHaveProperty("user_role");
    expect(Object.keys(contract.tables)).toEqual(
      expect.arrayContaining(["users", "identities", "roles", "views"]),
    );
  });

  it("reads the days of the week from the schema, Sunday first", () => {
    expect(contract.enums.event_day).toEqual([
      "sunday",
      "monday",
      "tuesday",
      "wednesday",
      "thursday",
      "friday",
      "saturday",
    ]);
  });

  it("groups the site's queries by app, reads for the web and CRUD for admin, beside the preset's", () => {
    const names = Object.keys(contract.queries);
    expect(names.filter((name) => name.startsWith("web."))).toEqual([
      "web.appearance.fetch",
      "web.connect.fetch",
      "web.content.fetch",
      "web.content.file",
      "web.content.list",
      "web.events.fetch",
      "web.events.list",
      "web.events.upcoming",
      "web.events.weekly",
      "web.sermons.fetch",
      "web.sermons.list",
      "web.staff.list",
    ]);
    expect(names.filter((name) => name.startsWith("admin."))).toHaveLength(45);
    expect(
      names
        .filter((name) => !/^(admin|web)\./.test(name))
        .map((name) => name.split(".")[0])
        .filter((group, at, groups) => groups.indexOf(group) === at),
    ).toEqual(["identities", "pages", "users", "views"]);
    expect(names).toHaveLength(94);
  });
});

describe("web", () => {
  it("lists the staff in their order", async () => {
    const staff = await db.web.staff.list();
    expect(staff).toHaveLength(3);
    expect(staff[0]).toMatchObject({
      id: 1,
      name: "Elder Name",
      role: "elder",
      bio: null,
      photo: null,
      email: null,
      phone: null,
    });
    expect(staff[0]?.summary).toMatch(/^A few words/);
  });

  it("lists the weekly events Sunday first, then by start", async () => {
    const events = await db.web.events.weekly();
    expect(events.map((event) => event.slug)).toEqual([
      "adult-sunday-school",
      "fellowship-time",
      "worship-service",
      "mens-breakfast-bible-study",
      "womens-bible-study",
      "stamp-ministry",
      "prayer-meeting",
      "volunteer-work-fellowship",
    ]);
    expect(events[2]).toMatchObject({
      date: "2026-01-04",
      recurring: true,
      weeks: null,
      start_time: "10:00:00",
      end_time: "11:30:00",
      image: null,
    });
    expect(events[2]?.summary).toMatch(/^We gather on Sunday morning/);
    expect(events[2]).not.toHaveProperty("body");
    expect(events[5]).toMatchObject({ slug: "stamp-ministry", weeks: [1, 3] });
    expect(events[6]).not.toHaveProperty("note");
  });

  it("lists the calendar's events: the weekly ones, then the one-offs to come", async () => {
    const events = await db.web.events.list({ from: "2026-01-01" });
    expect(events.map((event) => event.slug)).toEqual(
      (await db.web.events.weekly()).map((event) => event.slug),
    );
    expect(events[0]).not.toHaveProperty("body");
  });

  it("finds an event by slug, with what is written about it, or nothing", async () => {
    const found = await db.web.events.fetch.first({ slug: "prayer-meeting" });
    expect(found).toMatchObject({
      title: "Prayer Meeting",
      date: "2026-01-08",
      recurring: true,
    });
    // What the seed writes as paragraphs is kept as the tree of them.
    expect(found?.body).toMatchObject({
      type: "root",
      children: [
        {
          type: "element",
          tagName: "p",
          properties: {},
          children: [
            {
              type: "text",
              value: expect.stringMatching(/^We set aside time/),
            },
          ],
        },
        { type: "element", tagName: "p" },
      ],
    });
    expect(await db.web.events.fetch.first({ slug: "nope" })).toBeNull();
  });

  it("has no upcoming one-offs and no sermons until admin adds them", async () => {
    expect(await db.web.events.upcoming({ from: "2026-01-01" })).toEqual([]);
    expect(await db.web.sermons.list({ limit: 3 })).toEqual([]);
    expect(await db.web.sermons.fetch.first({ slug: "nope" })).toBeNull();
  });
  it("holds no content until the admin writes a page", async () => {
    expect(await db.web.content.list()).toEqual([]);
    // The pages of the site's tree and the one with a table of its own are not content, and neither are
    // the pages whose words are the interface's.
    for (const slug of ["index", "about-us", "connect", "events", "nope"]) {
      expect(await db.web.content.fetch.first({ slug }), slug).toBeNull();
    }
  });

  it("reads the home page as the root of the pages, About Us and the events page under it, and no query of their own", async () => {
    expect(Object.keys(contract.queries).join()).not.toMatch(
      /\.(home|about)\./,
    );
    const tree = await db.pages.published.tree();
    expect(tree).toMatchObject([
      {
        path: "/",
        parent_id: null,
        title: "Butte Bible Fellowship – The Church on Pillsbury Road",
        description: "A non-denominational local church in Chico, California.",
      },
      {
        path: "/about-us",
        parent_id: tree[0]!.id,
        title: "About Us",
        description:
          "A clean canvas: passing the baton to a new generation of Christ followers.",
      },
      {
        path: "/events",
        parent_id: tree[0]!.id,
        title: "Events",
        description:
          "Our gatherings at 2255 Pillsbury Road. Everyone is welcome.",
      },
    ]);
  });

  it("reads the connect page: the header it opens with, how to find and reach the church, and nothing written yet", async () => {
    const connect = await db.web.connect.fetch.first();
    expect(connect).toEqual({
      title: "Connect",
      description:
        "We’d love to meet you. Here are the people to ask for, and how to reach us.",
      address: "2255 Pillsbury Road, Chico, California 95926",
      phone: "530-892-0521",
      fax: "530-898-1851",
      email: "office@bbfchurchchico.org",
      // The hours the office keeps: a line of text to a line of the page.
      hours:
        "Tuesday–Thursday: 9am–4pm\nFriday: 9am–noon\nSaturday, Sunday, Monday: closed",
      body: null,
    });
    expect(await db.web.connect.fetch()).toHaveLength(1);
  });

  it("reads how the site looks: nothing set over its theme yet", async () => {
    expect(await db.web.appearance.fetch.first()).toEqual({
      patch: {},
      input: {},
    });
    expect(await db.web.appearance.fetch()).toHaveLength(1);
  });
});

describe("admin.people", () => {
  const bio = {
    type: "root",
    children: [
      {
        type: "element",
        tagName: "p",
        properties: {},
        children: [{ type: "text", value: "A pastor's story." }],
      },
    ],
  };

  const member = {
    first_name: "Pastor",
    last_name: "Name",
    role: "pastor" as const,
    email: "pastor@example.com",
  };

  const photo = "https://cdn.example.com/staff/pastor.jpg";

  it("creates, reads, updates and deletes a person", async () => {
    const created = await db.admin.people.create.first(member);
    expect(created?.created_at).toBeInstanceOf(Date);
    const id = created!.id;

    // A member is created without a photo or a bio: each is set on its own.
    expect(await db.admin.people.fetch.first({ id })).toMatchObject({
      first_name: "Pastor",
      last_name: "Name",
      name: "Pastor Name",
      title: null,
      address: null,
      birthday: null,
      summary: null,
      bio: null,
      phone: null,
      photo: null,
      email: member.email,
    });
    const portrayed = await db.admin.people.photo.first({ id, photo });
    expect(portrayed?.updated_at).toBeInstanceOf(Date);
    expect(await db.admin.people.fetch.first({ id })).toMatchObject({
      photo,
      email: member.email,
    });
    expect(await db.admin.people.photo.first({ id: 0, photo })).toBeNull();

    const tz = "America/Los_Angeles";
    const page = { size: 25, offset: 0, tz, sort: "role", direction: "asc" };
    const today = new Intl.DateTimeFormat("en-CA", {
      timeZone: tz,
      dateStyle: "short",
    }).format(new Date());
    const list = await db.admin.people.list(page);
    expect(list.map((row) => row.name)).toEqual([
      "Pastor Name",
      "Elder Name",
      "Elder Name",
      "Elder Name",
    ]);
    expect(list.map((row) => row.total)).toEqual([4, 4, 4, 4]);
    expect((await db.web.staff.list())[0]?.name).toBe("Pastor Name");

    expect(
      (await db.admin.people.list({ ...page, q: "PASTOR" })).map((r) => r.name),
    ).toEqual(["Pastor Name"]);
    // The text is taken as typed: a wildcard of LIKE is the character itself.
    expect(await db.admin.people.list({ ...page, q: "%" })).toEqual([]);
    expect(await db.admin.people.list({ ...page, q: "_" })).toEqual([]);
    expect(await db.admin.people.list({ ...page, q: "\\" })).toEqual([]);
    expect(await db.admin.people.list({ ...page, q: "r N" })).toHaveLength(4);
    expect(
      (await db.admin.people.list({ ...page, role_is: "elder" })).map(
        (r) => r.name,
      ),
    ).toEqual(["Elder Name", "Elder Name", "Elder Name"]);
    expect(
      (await db.admin.people.list({ ...page, role_not: "elder" })).map(
        (r) => r.name,
      ),
    ).toEqual(["Pastor Name"]);
    expect(
      (
        await db.admin.people.list({
          ...page,
          role_is: "elder",
          role_not: "pastor",
        })
      ).map((r) => r.total),
    ).toEqual([3, 3, 3]);

    // The text is looked for in the email, the phone, the summary and the
    // bio too.
    expect(
      (await db.admin.people.list({ ...page, q: "@EXAMPLE" })).map(
        (r) => r.name,
      ),
    ).toEqual(["Pastor Name"]);
    expect(await db.admin.people.list({ ...page, q: "how long" })).toHaveLength(
      3,
    );
    expect(await db.admin.people.list({ ...page, q: "story" })).toEqual([]);
    // Near enough finds a member too: a misspelling, but not another word.
    expect(
      (await db.admin.people.list({ ...page, q: "Pastor Nme" })).map(
        (r) => r.name,
      ),
    ).toEqual(["Pastor Name"]);
    expect(
      (await db.admin.people.list({ ...page, q: "Eldre Name" })).map(
        (r) => r.name,
      ),
    ).toEqual(["Elder Name", "Elder Name", "Elder Name"]);
    // Two letters swapped, or one dropped, is within an edit or two of a
    // word, each word typed on its own; a word of four letters gets one edit.
    // Only where nothing is in or near the text: a word typed right finds
    // its members, and a misspelled one beside it widens nothing.
    expect(
      (await db.admin.people.list({ ...page, q: "Edler" })).map((r) => r.name),
    ).toEqual(["Elder Name", "Elder Name", "Elder Name"]);
    expect(
      (await db.admin.people.list({ ...page, q: "Eldr" })).map((r) => r.name),
    ).toEqual(["Elder Name", "Elder Name", "Elder Name"]);
    expect(await db.admin.people.list({ ...page, q: "Eldr Nmae" })).toEqual([]);
    expect(
      (await db.admin.people.list({ ...page, q: "Pastor Edler" })).map(
        (r) => r.name,
      ),
    ).toEqual(["Pastor Name"]);
    expect(await db.admin.people.list({ ...page, q: "Deacon" })).toEqual([]);
    expect(await db.admin.people.list({ ...page, q: "Bob" })).toEqual([]);

    // A text column held or not, whatever the case: the value, or whether
    // the column is filled in, an empty one counted as missing.
    expect(
      (await db.admin.people.list({ ...page, photo_is: "present" })).map(
        (r) => r.name,
      ),
    ).toEqual(["Pastor Name"]);
    expect(
      (await db.admin.people.list({ ...page, photo_not: "missing" })).map(
        (r) => r.name,
      ),
    ).toEqual(["Pastor Name"]);
    expect(
      await db.admin.people.list({ ...page, email_is: "missing" }),
    ).toHaveLength(3);
    expect(
      await db.admin.people.list({ ...page, email_not: "present" }),
    ).toHaveLength(3);
    expect(
      await db.admin.people.list({ ...page, summary_is: "missing" }),
    ).toHaveLength(1);
    expect(
      await db.admin.people.list({ ...page, phone_is: "present" }),
    ).toEqual([]);
    expect(
      (await db.admin.people.list({ ...page, name_is: "PASTOR NAME" })).map(
        (r) => r.name,
      ),
    ).toEqual(["Pastor Name"]);
    expect(
      (await db.admin.people.list({ ...page, name_is: "Pastor" })).map(
        (r) => r.name,
      ),
    ).toEqual([]);
    expect(
      (await db.admin.people.list({ ...page, name_not: "elder name" })).map(
        (r) => r.name,
      ),
    ).toEqual(["Pastor Name"]);
    // A column left empty is not what it does not hold.
    expect(
      await db.admin.people.list({ ...page, email_not: "pastor@example.com" }),
    ).toHaveLength(3);
    // The text a column carries, or does not, or starts or ends with, as
    // typed: a wildcard of LIKE is the character itself.
    expect(
      (await db.admin.people.list({ ...page, name_contains: "STOR" })).map(
        (r) => r.name,
      ),
    ).toEqual(["Pastor Name"]);
    expect(
      await db.admin.people.list({ ...page, email_contains: "%" }),
    ).toEqual([]);
    expect(await db.admin.people.list({ ...page, name_contains: "_" })).toEqual(
      [],
    );
    expect(
      (await db.admin.people.list({ ...page, name_not_contains: "Past" })).map(
        (r) => r.name,
      ),
    ).toEqual(["Elder Name", "Elder Name", "Elder Name"]);
    expect(
      await db.admin.people.list({ ...page, email_not_contains: "example" }),
    ).toHaveLength(3);
    expect(
      (await db.admin.people.list({ ...page, name_starts_with: "pa" })).map(
        (r) => r.name,
      ),
    ).toEqual(["Pastor Name"]);
    expect(
      await db.admin.people.list({ ...page, name_starts_with: "ame" }),
    ).toEqual([]);
    expect(
      await db.admin.people.list({ ...page, name_ends_with: "ame" }),
    ).toHaveLength(4);
    expect(
      (await db.admin.people.list({ ...page, photo_ends_with: ".JPG" })).map(
        (r) => r.name,
      ),
    ).toEqual(["Pastor Name"]);
    expect(
      await db.admin.people.list({ ...page, summary_contains: "elder" }),
    ).toHaveLength(3);
    expect(
      await db.admin.people.list({
        ...page,
        summary_starts_with: "A few",
        summary_ends_with: "fellowship.",
        name_is: "elder name",
      }),
    ).toHaveLength(3);
    await db.admin.people.update({
      id,
      ...member,
      summary: null,
      phone: "",
    });
    expect(
      await db.admin.people.list({ ...page, phone_is: "present" }),
    ).toEqual([]);
    expect(
      await db.admin.people.list({ ...page, phone_is: "missing" }),
    ).toHaveLength(4);
    expect(
      await db.admin.people.list({ ...page, phone_not: "missing" }),
    ).toEqual([]);
    // A page is `size` rows from `offset`, each carrying the whole count.
    expect(
      (await db.admin.people.list({ ...page, size: 2, offset: 2 })).map(
        (r) => r.total,
      ),
    ).toEqual([4, 4]);
    expect(await db.admin.people.list({ ...page, size: 2, offset: 4 })).toEqual(
      [],
    );

    expect(
      await db.admin.people.list({ ...page, created_on: today }),
    ).toHaveLength(4);
    expect(
      await db.admin.people.list({ ...page, updated_before: today }),
    ).toEqual([]);
    expect(
      await db.admin.people.list({ ...page, updated_after: today }),
    ).toEqual([]);
    expect(
      await db.admin.people.list({ ...page, created_before: today }),
    ).toEqual([]);
    expect(
      await db.admin.people.list({ ...page, created_on_or_after: today }),
    ).toHaveLength(4);
    expect(
      await db.admin.people.list({ ...page, updated_on_or_before: today }),
    ).toHaveLength(4);
    expect(
      await db.admin.people.list({
        ...page,
        created_on_or_after: today,
        created_on_or_before: today,
      }),
    ).toHaveLength(4);
    expect(
      await db.admin.people.list({
        ...page,
        updated_on_or_after: "2000-01-01",
        updated_on_or_before: "2000-12-31",
      }),
    ).toEqual([]);

    // The sort asked for, a null last either way, then the site's order.
    expect(
      (await db.admin.people.list({ ...page, direction: "desc" })).map(
        (r) => r.name,
      ),
    ).toEqual(["Elder Name", "Elder Name", "Elder Name", "Pastor Name"]);
    expect(
      (await db.admin.people.list({ ...page, sort: "name" })).map(
        (r) => r.name,
      ),
    ).toEqual(["Elder Name", "Elder Name", "Elder Name", "Pastor Name"]);
    expect(
      (
        await db.admin.people.list({ ...page, sort: "name", direction: "desc" })
      ).map((r) => r.name),
    ).toEqual(["Pastor Name", "Elder Name", "Elder Name", "Elder Name"]);
    for (const direction of ["asc", "desc"]) {
      expect(
        (await db.admin.people.list({ ...page, sort: "email", direction })).map(
          (r) => r.email,
        ),
      ).toEqual(["pastor@example.com", null, null, null]);
    }
    expect(
      (
        await db.admin.people.list({
          ...page,
          sort: "created_at",
          direction: "desc",
        })
      ).map((r) => r.name),
    ).toEqual(["Pastor Name", "Elder Name", "Elder Name", "Elder Name"]);

    const updated = await db.admin.people.update.first({
      ...member,
      id,
      role: "staff",
      summary: "Serving since 2010.",
      email: null,
      phone: "530-555-0100",
    });
    expect(updated?.updated_at).toBeInstanceOf(Date);
    // An update replaces the member's details, and leaves the photo and
    // the bio as they were.
    expect(await db.admin.people.fetch.first({ id })).toMatchObject({
      role: "staff",
      summary: "Serving since 2010.",
      bio: null,
      photo,
      email: null,
      phone: "530-555-0100",
    });
    const written = await db.admin.people.bio.first({ id, bio });
    expect(written?.updated_at).toBeInstanceOf(Date);
    expect((await db.admin.people.photo.first({ id, photo: null }))?.id).toBe(
      id,
    );
    expect(await db.admin.people.fetch.first({ id })).toMatchObject({
      role: "staff",
      summary: "Serving since 2010.",
      bio,
      photo: null,
    });
    expect(await db.admin.people.bio.first({ id: 0, bio })).toBeNull();
    // The bio's text and the phone are searched once they are written.
    expect(
      (await db.admin.people.list({ ...page, q: "pastor's story" })).map(
        (r) => r.name,
      ),
    ).toEqual(["Pastor Name"]);
    expect(
      (await db.admin.people.list({ ...page, q: "555-0100" })).map(
        (r) => r.name,
      ),
    ).toEqual(["Pastor Name"]);

    // Without a sort, a search lists the nearest first: the exact match
    // before the near one, though the site's order would put it after.
    const near = await db.admin.people.create.first({
      ...member,
      first_name: "Near",
      phone: "530-555-0101",
    });
    const unsorted = { ...page, sort: null };
    expect(
      (await db.admin.people.list({ ...unsorted, q: "530-555-0100" })).map(
        (r) => r.name,
      ),
    ).toEqual(["Pastor Name", "Near Name"]);
    expect(
      (await db.admin.people.list({ ...page, q: "530-555-0100" })).map(
        (r) => r.name,
      ),
    ).toEqual(["Near Name", "Pastor Name"]);
    expect((await db.admin.people.list(unsorted)).map((r) => r.name)).toEqual([
      "Near Name",
      "Elder Name",
      "Elder Name",
      "Elder Name",
      "Pastor Name",
    ]);
    await db.admin.people.delete({ id: near!.id });
    expect((await db.web.staff.list()).map((row) => row.name)).toEqual([
      "Elder Name",
      "Elder Name",
      "Elder Name",
      "Pastor Name",
    ]);

    expect(await db.admin.people.delete({ id })).toBe(1);
    expect(await db.admin.people.fetch.first({ id })).toBeNull();
    expect(await db.admin.people.delete({ id })).toBe(0);
  });

  it("carries no status: whoever serves the church is on the site once written", async () => {
    const created = await db.admin.people.create.first({
      first_name: "Office",
      last_name: "Name",
      role: "staff",
    });
    expect(
      await db.admin.people.fetch.first({ id: created!.id }),
    ).not.toHaveProperty("status");
    expect((await db.web.staff.list()).map((row) => row.name)).toEqual([
      "Elder Name",
      "Elder Name",
      "Elder Name",
      "Office Name",
    ]);
    expect(await db.admin.people.delete({ id: created!.id })).toBe(1);
  });

  it("keeps a member off the site, with all that is kept of them", async () => {
    const created = await db.admin.people.create.first({
      first_name: "Pew",
      last_name: "Abbott",
      role: "member",
      title: "Greeter",
      address: "123 Main St\nButte, MT 59701",
      birthday: "1980-04-12",
    });
    const id = created!.id;
    expect(await db.admin.people.fetch.first({ id })).toMatchObject({
      name: "Pew Abbott",
      role: "member",
      title: "Greeter",
      address: "123 Main St\nButte, MT 59701",
      birthday: "1980-04-12",
    });
    expect((await db.web.staff.list()).map((row) => row.name)).toEqual([
      "Elder Name",
      "Elder Name",
      "Elder Name",
    ]);

    const page = {
      size: 25,
      offset: 0,
      tz: "America/Los_Angeles",
      sort: null,
      direction: "asc",
    };
    // The members come after those who serve, and by name is by last name.
    expect((await db.admin.people.list(page)).at(-1)?.name).toBe("Pew Abbott");
    expect(
      (await db.admin.people.list({ ...page, sort: "name" }))[0]?.name,
    ).toBe("Pew Abbott");
    expect(
      (await db.admin.people.list({ ...page, role_not: "member" })).map(
        (row) => row.name,
      ),
    ).toEqual(["Elder Name", "Elder Name", "Elder Name"]);
    // The title and the address are searched and filtered.
    for (const q of ["greeter", "main st"]) {
      expect(
        (await db.admin.people.list({ ...page, q })).map((row) => row.name),
      ).toEqual(["Pew Abbott"]);
    }
    expect(
      (await db.admin.people.list({ ...page, address_contains: "butte" })).map(
        (row) => row.name,
      ),
    ).toEqual(["Pew Abbott"]);
    expect(
      await db.admin.people.list({ ...page, title_is: "present" }),
    ).toHaveLength(1);
    expect(await db.admin.people.delete({ id })).toBe(1);
  });

  it("makes a person a member unless told otherwise", async () => {
    const [row] = await db.build
      .insertInto("people")
      .values({ first_name: "Plain", last_name: "Name" })
      .returning(["id", "role", "name"])
      .execute();
    expect(row).toMatchObject({ role: "member", name: "Plain Name" });
    expect(await db.admin.people.delete({ id: row!.id })).toBe(1);
  });

  it("refuses a role that is not one", async () => {
    await expect(
      db.admin.people.create({ ...member, role: "deacon" as never }),
    ).rejects.toThrow(/role: Invalid option/);
  });
});

describe("admin.content", () => {
  /* The top of the content, in the admin's own order, in the church's time. */
  const top = { direction: "asc", tz: "America/Los_Angeles" };

  /* Two pages to list, written here: the content holds none of its own. */
  const WRITTEN = ["core-beliefs", "welcome"];

  const paragraph = (value: string) => ({
    type: "root",
    children: [
      {
        type: "element",
        tagName: "p",
        properties: {},
        children: [{ type: "text", value }],
      },
    ],
  });

  beforeAll(async () => {
    const welcome = await db.admin.content.create.first({
      slug: "welcome",
      title: "Welcome to the Fellowship",
      description: "A non-denominational local church in Chico, California.",
    });
    await db.admin.content.body({
      id: welcome!.id,
      body: paragraph("Whether you are curious about Christianity or not."),
    });
    const beliefs = await db.admin.content.create.first({
      slug: "core-beliefs",
      title: "Core Beliefs – Butte Bible Fellowship",
      description: "A new community for the cause of Christ.",
    });
    await db.admin.content.body({
      id: beliefs!.id,
      body: paragraph("What the church holds to be true."),
    });
  });

  const article = {
    type: "root",
    children: [
      {
        type: "element",
        tagName: "div",
        properties: { dataDirective: "invite-card" },
        children: [
          {
            type: "element",
            tagName: "p",
            properties: {},
            children: [
              { type: "text", value: "Membership at the fellowship." },
            ],
          },
        ],
      },
    ],
  };

  const slugs = async (
    search: Partial<Parameters<typeof db.admin.content.list>[0]>,
  ) =>
    (await db.admin.content.list({ ...top, ...search })).map((row) => row.slug);

  it("creates a page, which the web reads, and writes what is on it on its own", async () => {
    const created = await db.admin.content.create.first({
      slug: "membership",
      title: "Membership – Butte Bible Fellowship",
    });
    expect(created?.created_at).toBeInstanceOf(Date);
    const id = created!.id;

    // A page is created with its metadata alone: its body is set on its own.
    // It is an article, and holds nothing yet.
    expect(await db.admin.content.fetch.first({ id })).toMatchObject({
      mime: "application/vnd.bbf.article+json",
      slug: "membership",
      description: null,
      body: null,
      size: 0,
    });
    expect((await db.web.content.list()).map((row) => row.slug)).toContain(
      "membership",
    );

    // Its size is written with its body: the bytes of the body as text.
    const written = await db.admin.content.body.first({ id, body: article });
    expect(written?.updated_at).toBeInstanceOf(Date);
    expect(written?.size).toBeGreaterThan(
      "Membership at the fellowship.".length,
    );
    expect(
      await db.admin.content.body.first({ id: 0, body: article }),
    ).toBeNull();

    // An update replaces the metadata, and leaves the body.
    const updated = await db.admin.content.update.first({
      id,
      slug: "membership",
      title: "Belonging – Butte Bible Fellowship",
      description: "How to join the fellowship.",
    });
    expect(updated?.updated_at).toBeInstanceOf(Date);
    expect(await db.admin.content.fetch.first({ id })).toMatchObject({
      title: "Belonging – Butte Bible Fellowship",
      description: "How to join the fellowship.",
      body: article,
      size: written!.size,
    });
    expect(await db.web.content.fetch.first({ slug: "membership" })).toEqual({
      slug: "membership",
      title: "Belonging – Butte Bible Fellowship",
      description: "How to join the fellowship.",
      body: article,
    });

    await db.admin.content.body({ id, body: null });
    expect(await db.admin.content.fetch.first({ id })).toMatchObject({
      body: null,
      size: 0,
    });

    expect(await db.admin.content.delete({ id })).toBe(1);
    expect(await db.admin.content.fetch.first({ id })).toBeNull();
    expect(await db.admin.content.delete({ id })).toBe(0);
    expect(await db.web.content.fetch.first({ slug: "membership" })).toBeNull();
  });

  it("is a document of whatever media type it is given, written as one is served", async () => {
    const made = await db.build
      .insertInto("content")
      .values({
        slug: "bulletin",
        title: "Bulletin",
        mime: "application/pdf",
        url: "https://files.test/bulletin.pdf",
      })
      .returning(["id", "mime"])
      .executeTakeFirstOrThrow();
    expect(made.mime).toBe("application/pdf");
    expect(await slugs({ mime_is: "application/pdf" })).toEqual(["bulletin"]);
    expect(await slugs({ mime_starts_with: "application/vnd.bbf" })).toEqual(
      WRITTEN,
    );
    await db.admin.content.delete({ id: made.id });
    for (const mime of ["", "pdf", "Image/PNG", "image/", "image/png; q=1"]) {
      await expect(
        db.build
          .insertInto("content")
          .values({
            slug: "refused",
            title: "Refused",
            mime,
            url: "https://files.test/refused",
          })
          .execute(),
        mime,
      ).rejects.toThrow(/content_mime_check/);
    }
  });

  it("refuses a slug already taken", async () => {
    expect(
      await refusal(
        db.admin.content.create({ slug: "welcome", title: "Another welcome" }),
      ),
    ).toMatch(/content_article_slug/);
  });

  describe("a file", () => {
    const PDF = "application/pdf";
    const bulletin = {
      slug: "Bulletin 2026-12-06.pdf",
      title: "Bulletin 2026-12-06",
      mime: PDF,
      size: 2048,
      url: "https://files.test/content/Bulletin-x7Yq.pdf",
    };

    it("is kept as a document of its own media type, with its size and where it is read, and nothing written on it", async () => {
      const made = await db.admin.content.store.first(bulletin);
      expect(made).toMatchObject({ slug: bulletin.slug });
      expect(
        await db.admin.content.fetch.first({ id: made!.id }),
      ).toMatchObject({
        folder_id: null,
        mime: PDF,
        slug: bulletin.slug,
        title: bulletin.title,
        description: null,
        body: null,
        size: 2048,
        url: bulletin.url,
      });
      // The admin lists it among the documents, and finds it by its type.
      expect(await slugs({ mime_is: PDF })).toEqual([bulletin.slug]);
      expect(await slugs({ q: "bulletin" })).toEqual([bulletin.slug]);
      await db.admin.content.delete({ id: made!.id });
    });

    it("is no page of the site: the web reads the articles alone", async () => {
      const made = await db.admin.content.store.first({
        ...bulletin,
        slug: "bulletin",
      });
      expect(await db.web.content.fetch.first({ slug: "bulletin" })).toBeNull();
      expect((await db.web.content.list()).map((row) => row.slug)).toEqual(
        WRITTEN,
      );
      await db.admin.content.delete({ id: made!.id });
    });

    it("is read by the site at its path, the folders it is filed under and its own name", async () => {
      const at = (...path: string[]) =>
        db.web.content.file.first({ path: JSON.stringify(path) });
      const year = await db.admin.folders.create.first({ name: "2026" });
      const month = await db.admin.folders.create.first({
        name: "December",
        parent_id: year!.id,
      });
      const top = await db.admin.content.store.first(bulletin);
      const filed = await db.admin.content.store.first({
        ...bulletin,
        folder_id: month!.id,
        size: 4096,
        url: "https://files.test/content/Bulletin-k2Pd.pdf",
      });

      // At the top its name alone is its path, and under folders theirs
      // lead to it: each path its own file.
      const read = await at(bulletin.slug);
      expect(read).toEqual({
        mime: PDF,
        size: 2048,
        url: bulletin.url,
        updated_at: expect.any(Date),
      });
      expect(await at("2026", "December", bulletin.slug)).toMatchObject({
        size: 4096,
        url: "https://files.test/content/Bulletin-k2Pd.pdf",
      });

      // A path short of the file, past it, through a folder that is not
      // there, or of no steps at all names no file.
      expect(await at("2026", bulletin.slug)).toBeNull();
      expect(await at("December", bulletin.slug)).toBeNull();
      expect(await at("2026", "December")).toBeNull();
      expect(await at("2026", "December", bulletin.slug, "more")).toBeNull();
      expect(await at("2025", "December", bulletin.slug)).toBeNull();
      expect(await at()).toBeNull();
      // An article is no file, though a path names it.
      expect(await at(WRITTEN[0]!)).toBeNull();

      await db.admin.content.delete({ id: top!.id });
      await db.admin.content.delete({ id: filed!.id });
      expect(await at(bulletin.slug)).toBeNull();
      await db.admin.folders.delete({ id: month!.id });
      await db.admin.folders.delete({ id: year!.id });
    });

    it("is a file or an article, never both and never neither", async () => {
      // An article has no file.
      await expect(
        db.build
          .insertInto("content")
          .values({ slug: "kept", title: "Kept", url: bulletin.url })
          .execute(),
      ).rejects.toThrow(/content_kept/);
      // A file has one, and nothing is written on it.
      await expect(
        db.build
          .insertInto("content")
          .values({ slug: "kept", title: "Kept", mime: PDF })
          .execute(),
      ).rejects.toThrow(/content_kept/);
      const made = await db.admin.content.store.first(bulletin);
      expect(
        await constraint(
          db.admin.content.body({ id: made!.id, body: article }),
        ),
      ).toBe("content_kept");
      await db.admin.content.delete({ id: made!.id });
    });

    it("has its name to itself among what is beside it alone, where an article's slug is its own among all the articles", async () => {
      const folder = await db.admin.folders.create.first({ name: "2026" });
      const top = await db.admin.content.store.first(bulletin);
      // The same name again, in another folder: another file.
      const filed = await db.admin.content.store.first({
        ...bulletin,
        folder_id: folder!.id,
      });
      expect(filed).not.toBeNull();
      // Beside the first, it is refused.
      expect(await constraint(db.admin.content.store(bulletin))).toBe(
        "content_folder_slug",
      );
      // A file may go by an article's slug, where it is not beside it: the
      // site reads the article at that slug, and never the file.
      const named = await db.admin.content.store.first({
        ...bulletin,
        slug: "welcome",
        folder_id: folder!.id,
      });
      expect(named).not.toBeNull();
      expect(
        await constraint(
          db.admin.content.store({ ...bulletin, slug: "welcome" }),
        ),
      ).toBe("content_folder_slug");
      // An article's slug is still taken wherever the article is filed.
      expect(
        await constraint(
          db.admin.content.create({
            slug: "welcome",
            title: "Welcome again",
            folder_id: folder!.id,
          }),
        ),
      ).toBe("content_article_slug");

      for (const made of [top, filed, named]) {
        await db.admin.content.delete({ id: made!.id });
      }
      await db.admin.folders.delete({ id: folder!.id });
    });

    it("is named by one step of a path, as a folder is", async () => {
      for (const slug of [
        "",
        "a/b",
        "a\\b",
        "what?",
        "#1",
        "100%",
        ".",
        "..",
      ]) {
        expect(
          await constraint(db.admin.content.store({ ...bulletin, slug })),
          slug,
        ).toBe("content_slug_step");
      }
    });

    it("counts toward the folders above it by its size", async () => {
      const folder = await db.admin.folders.create.first({ name: "Bulletins" });
      const made = await db.admin.content.store.first({
        ...bulletin,
        folder_id: folder!.id,
      });
      expect(
        await db.admin.folders.fetch.first({ id: folder!.id }),
      ).toMatchObject({ size: 2048, count: 1 });
      await db.admin.content.delete({ id: made!.id });
      expect(
        await db.admin.folders.fetch.first({ id: folder!.id }),
      ).toMatchObject({ size: 0, count: 0 });
      await db.admin.folders.delete({ id: folder!.id });
    });
  });

  it("lists the pages filed in one folder, or at the top, sorted", async () => {
    // At the top, in the admin's own order, by title, each with its body.
    const listed = await db.admin.content.list(top);
    expect(listed.map((row) => row.slug)).toEqual(WRITTEN);
    expect(listed.every((row) => row.folder_id === null)).toBe(true);
    expect(listed[0]).toHaveProperty("body");
    expect(listed[0]).not.toHaveProperty("search");

    // A sort, either way, and the admin's own order after it.
    expect(await slugs({ sort: "title" })).toEqual(WRITTEN);
    expect(await slugs({ sort: "title", direction: "desc" })).toEqual(
      [...WRITTEN].reverse(),
    );
    expect(await slugs({ sort: "slug", direction: "desc" })).toEqual(
      [...WRITTEN].reverse(),
    );
    expect(await slugs({ sort: "slug" })).toEqual(WRITTEN);
    expect(await slugs({ sort: "created_at", direction: "desc" })).toEqual(
      WRITTEN,
    );
    expect(await slugs({ sort: "updated_at" })).toEqual([...WRITTEN].reverse());
    // By size, the shorter body first; by media type, where every page
    // is an article, the admin's own order.
    expect(listed.map((row) => row.size)).toEqual([
      listed[0]!.size,
      listed[0]!.size + 17,
    ]);
    expect(await slugs({ sort: "size" })).toEqual(WRITTEN);
    expect(await slugs({ sort: "size", direction: "desc" })).toEqual(
      [...WRITTEN].reverse(),
    );
    expect(await slugs({ sort: "mime", direction: "desc" })).toEqual(WRITTEN);

    // A folder no page is filed in lists none.
    expect(await slugs({ folder_id: 0 })).toEqual([]);
  });

  it("searches a folder's pages for a text, in all that is written of them, the nearest first", async () => {
    // The title, the slug, the description and the body, whatever the case.
    expect(await slugs({ q: "WELCOME" })).toEqual(["welcome"]);
    expect(await slugs({ q: "core-beliefs" })).toEqual(["core-beliefs"]);
    expect(await slugs({ q: "cause of christ" })).toEqual(["core-beliefs"]);
    expect(await slugs({ q: "curious about" })).toEqual(["welcome"]);
    expect(await slugs({ q: "fellowship" })).toEqual(WRITTEN);
    expect(await slugs({ q: "sermon" })).toEqual([]);
    // What is typed is the text itself, never a wildcard.
    expect(await slugs({ q: "%" })).toEqual([]);
    expect(await slugs({ q: "_" })).toEqual([]);
    // A misspelling still finds its page.
    expect(await slugs({ q: "beleifs" })).toEqual(["core-beliefs"]);
    // A sort asked for holds over the nearness.
    expect(
      await slugs({ q: "fellowship", sort: "title", direction: "desc" }),
    ).toEqual([...WRITTEN].reverse());
    // The folder alone is searched: one that holds nothing finds nothing.
    expect(await slugs({ q: "welcome", folder_id: 0 })).toEqual([]);
  });

  it("filters a folder's pages on the title, the slug, the media type and the day last changed", async () => {
    expect(await slugs({ title_contains: "BELIEFS" })).toEqual([
      "core-beliefs",
    ]);
    expect(await slugs({ title_not_contains: "beliefs" })).toEqual(["welcome"]);
    expect(await slugs({ title_starts_with: "welcome" })).toEqual(["welcome"]);
    expect(await slugs({ title_ends_with: "fellowship" })).toEqual(WRITTEN);
    expect(await slugs({ title_is: "welcome to the fellowship" })).toEqual([
      "welcome",
    ]);
    expect(await slugs({ title_not: "Welcome to the Fellowship" })).toEqual([
      "core-beliefs",
    ]);
    expect(await slugs({ slug_is: "welcome" })).toEqual(["welcome"]);
    expect(await slugs({ slug_not: "welcome" })).toEqual(["core-beliefs"]);
    expect(await slugs({ slug_contains: "-" })).toEqual(["core-beliefs"]);
    expect(await slugs({ slug_not_contains: "-" })).toEqual(["welcome"]);
    expect(await slugs({ slug_starts_with: "core" })).toEqual(["core-beliefs"]);
    expect(await slugs({ slug_ends_with: "come" })).toEqual(["welcome"]);
    // Every page has a title and a slug.
    expect(await slugs({ title_is: "missing" })).toEqual([]);
    expect(await slugs({ slug_is: "present" })).toEqual(WRITTEN);
    // What is typed is the text itself, never a wildcard.
    expect(await slugs({ title_contains: "%" })).toEqual([]);

    // Every page is an article, by its media type, filtered as text is.
    expect(
      await slugs({ mime_is: "application/vnd.bbf.article+json" }),
    ).toEqual(WRITTEN);
    expect(
      await slugs({ mime_not: "application/vnd.bbf.article+json" }),
    ).toEqual([]);
    expect(await slugs({ mime_starts_with: "application/" })).toEqual(WRITTEN);
    expect(await slugs({ mime_starts_with: "image/" })).toEqual([]);
    expect(await slugs({ mime_ends_with: "+JSON" })).toEqual(WRITTEN);
    expect(await slugs({ mime_contains: "article" })).toEqual(WRITTEN);
    expect(await slugs({ mime_not_contains: "article" })).toEqual([]);

    const today = new Intl.DateTimeFormat("en-CA", {
      timeZone: top.tz,
    }).format(new Date());
    expect(await slugs({ updated_on: today })).toEqual(WRITTEN);
    expect(await slugs({ updated_on_or_after: today })).toEqual(WRITTEN);
    expect(await slugs({ updated_on_or_before: today })).toEqual(WRITTEN);
    expect(await slugs({ updated_before: today })).toEqual([]);
    expect(await slugs({ updated_after: today })).toEqual([]);

    // A filter narrows a search, and another filter.
    expect(await slugs({ q: "fellowship", slug_starts_with: "wel" })).toEqual([
      "welcome",
    ]);
    expect(
      await slugs({ title_contains: "fellowship", slug_contains: "core" }),
    ).toEqual(["core-beliefs"]);
  });

  it("files a page in a folder, and back at the top, and leaves when it was changed", async () => {
    const folder = await db.admin.folders.create.first({ name: "Filed" });
    const id = (await db.admin.content.list(top))[0]!.id;
    const before = await db.admin.content.fetch.first({ id });

    expect(
      await db.admin.content.folder.first({ id, folder_id: folder!.id }),
    ).toEqual({ id, folder_id: folder!.id });
    expect(await slugs({ folder_id: folder!.id })).toEqual(["core-beliefs"]);
    expect(await slugs({})).toEqual(["welcome"]);
    expect(await db.admin.content.fetch.first({ id })).toMatchObject({
      folder_id: folder!.id,
      updated_at: before!.updated_at,
    });

    // A page is written straight into a folder, too.
    const created = await db.admin.content.create.first({
      slug: "filed-at-birth",
      title: "Filed at birth",
      folder_id: folder!.id,
    });
    expect(await slugs({ folder_id: folder!.id })).toEqual([
      "core-beliefs",
      "filed-at-birth",
    ]);
    await db.admin.content.delete({ id: created!.id });

    // Neither a folder that is not there, nor a page that is not.
    expect(
      await refusal(db.admin.content.folder({ id, folder_id: 0 })),
    ).toMatch(/content_folder_id_fkey/);
    expect(
      await db.admin.content.folder.first({ id: 0, folder_id: null }),
    ).toBeNull();

    expect(await db.admin.content.folder.first({ id })).toEqual({
      id,
      folder_id: null,
    });
    expect(await slugs({})).toEqual(WRITTEN);
    await db.admin.folders.delete({ id: folder!.id });
  });
});

describe("admin.folders", () => {
  /* A level in its own order, by name. */
  const level = { direction: "asc" };

  const names = async (
    parent_id?: number,
    order: Partial<Parameters<typeof db.admin.folders.list>[0]> = {},
  ) =>
    (await db.admin.folders.list({ ...level, parent_id, ...order })).map(
      (row) => row.name,
    );

  const paragraph = (value: string) => ({
    type: "root",
    children: [
      {
        type: "element",
        tagName: "p",
        properties: {},
        children: [{ type: "text", value }],
      },
    ],
  });

  it("nests folders, lists each level by name, and counts what each holds", async () => {
    expect(await names()).toEqual([]);

    const sermons = await db.admin.folders.create.first({ name: "Sermons" });
    const news = await db.admin.folders.create.first({ name: "News" });
    expect(sermons?.created_at).toBeInstanceOf(Date);
    const series = await db.admin.folders.create.first({
      name: "Romans",
      parent_id: sermons!.id,
    });
    const deep = await db.admin.folders.create.first({
      name: "Chapter 8",
      parent_id: series!.id,
    });
    const document = await db.admin.content.create.first({
      slug: "no-condemnation",
      title: "No Condemnation",
      folder_id: sermons!.id,
    });

    expect(await names()).toEqual(["News", "Sermons"]);
    expect(await names(sermons!.id)).toEqual(["Romans"]);

    // Searched, a level lists the folders its text names, whatever the
    // case, a misspelling forgiven, and no folder of another level.
    const found = async (q: string, parent_id?: number) =>
      (await db.admin.folders.list({ ...level, q, parent_id })).map(
        (row) => row.name,
      );
    expect(await found("SERM")).toEqual(["Sermons"]);
    expect(await found("s")).toEqual(["News", "Sermons"]);
    expect(await found("sermosn")).toEqual(["Sermons"]);
    expect(await found("romans")).toEqual([]);
    expect(await found("romans", sermons!.id)).toEqual(["Romans"]);
    expect(await found("%")).toEqual([]);
    expect(await names(series!.id)).toEqual(["Chapter 8"]);
    expect(await names(deep!.id)).toEqual([]);

    // A folder counts the folders and the pages it holds itself, and none
    // of what those hold.
    const listed = await db.admin.folders.list(level);
    expect(listed.map((row) => [row.name, row.count])).toEqual([
      ["News", 0],
      ["Sermons", 2],
    ]);
    expect(
      await db.admin.folders.fetch.first({ id: series!.id }),
    ).toMatchObject({ name: "Romans", parent_id: sermons!.id, count: 1 });
    expect(await db.admin.folders.fetch.first({ id: 0 })).toBeNull();

    // A folder is as big as every document under it, however deep, and
    // was changed when the last of them, or of its folders, was.
    const size = async (id: number) =>
      (await db.admin.folders.fetch.first({ id }))!.size;
    const changed = async (id: number) =>
      (await db.admin.folders.fetch.first({ id }))!.updated_at;
    expect(await size(sermons!.id)).toBe(0);
    const made = await changed(news!.id);
    expect(made).toBeInstanceOf(Date);
    const verse = await db.admin.content.create.first({
      slug: "more-than-conquerors",
      title: "More Than Conquerors",
      folder_id: deep!.id,
    });
    const shallow = await db.admin.content.body.first({
      id: document!.id,
      body: paragraph("There is therefore now no condemnation."),
    });
    const buried = await db.admin.content.body.first({
      id: verse!.id,
      body: paragraph("In all these things."),
    });
    expect(await size(deep!.id)).toBe(buried!.size);
    expect(await size(series!.id)).toBe(buried!.size);
    expect(await size(sermons!.id)).toBe(shallow!.size + buried!.size);
    expect(await size(news!.id)).toBe(0);
    expect(await changed(sermons!.id)).toEqual(buried!.updated_at);
    expect(await changed(deep!.id)).toEqual(buried!.updated_at);
    expect(await changed(news!.id)).toEqual(made);
    // The list reads the same of each folder of its level.
    expect(
      (await db.admin.folders.list(level)).map((row) => [
        row.name,
        row.size,
        row.updated_at,
      ]),
    ).toEqual([
      ["News", 0, made],
      ["Sermons", shallow!.size + buried!.size, buried!.updated_at],
    ]);

    // A level sorts by what its folders show under a column, either way,
    // and by name after it.
    expect(await names(undefined, { sort: "name", direction: "desc" })).toEqual(
      ["Sermons", "News"],
    );
    expect(await names(undefined, { sort: "size" })).toEqual([
      "News",
      "Sermons",
    ]);
    expect(await names(undefined, { sort: "size", direction: "desc" })).toEqual(
      ["Sermons", "News"],
    );
    expect(
      await names(undefined, { sort: "updated_at", direction: "desc" }),
    ).toEqual(["Sermons", "News"]);
    expect(await names(undefined, { sort: "updated_at" })).toEqual([
      "News",
      "Sermons",
    ]);
    // By when each was made, which two made at once share: by name then.
    const made_at = (name: string) =>
      listed.find((row) => row.name === name)!.created_at.getTime();
    const oldest = ["News", "Sermons"].sort(
      (a, b) => made_at(a) - made_at(b) || a.localeCompare(b),
    );
    const newest = ["News", "Sermons"].sort(
      (a, b) => made_at(b) - made_at(a) || a.localeCompare(b),
    );
    expect(await names(undefined, { sort: "created_at" })).toEqual(oldest);
    expect(
      await names(undefined, { sort: "created_at", direction: "desc" }),
    ).toEqual(newest);
    await db.admin.content.delete({ id: verse!.id });
    // What is taken out of a folder is no longer counted in it.
    expect(await size(sermons!.id)).toBe(shallow!.size);

    // A name is a folder's own among those beside it, the top's too.
    expect(await refusal(db.admin.folders.create({ name: "News" }))).toMatch(
      /folders_parent_id_name_key/,
    );
    expect(
      await refusal(
        db.admin.folders.create({ name: "Romans", parent_id: sermons!.id }),
      ),
    ).toMatch(/folders_parent_id_name_key/);
    expect(await refusal(db.admin.folders.create({ name: "" }))).toMatch(
      /folders_name_check/,
    );
    // The same name under another folder is another folder's.
    const twin = await db.admin.folders.create.first({
      name: "Romans",
      parent_id: news!.id,
    });

    // Renamed, it stays where it is.
    const renamed = await db.admin.folders.update.first({
      id: series!.id,
      name: "Letter to the Romans",
    });
    expect(renamed?.updated_at).toBeInstanceOf(Date);
    expect(await names(sermons!.id)).toEqual(["Letter to the Romans"]);
    expect(
      await db.admin.folders.update.first({ id: 0, name: "Nothing" }),
    ).toBeNull();

    // Moved, it takes what it holds with it: never into itself, nor under
    // a folder of its own.
    expect(
      await db.admin.folders.parent.first({
        id: sermons!.id,
        parent_id: sermons!.id,
      }),
    ).toBeNull();
    expect(
      await db.admin.folders.parent.first({
        id: sermons!.id,
        parent_id: deep!.id,
      }),
    ).toBeNull();
    expect(
      await db.admin.folders.parent.first({
        id: series!.id,
        parent_id: news!.id,
      }),
    ).toMatchObject({ id: series!.id });
    expect(await names(news!.id)).toEqual(["Letter to the Romans", "Romans"]);
    expect(await names(series!.id)).toEqual(["Chapter 8"]);
    expect(await names(sermons!.id)).toEqual([]);
    // To the top, when no folder is named.
    expect(
      await db.admin.folders.parent.first({ id: series!.id }),
    ).toMatchObject({ id: series!.id });
    expect(await names()).toEqual(["Letter to the Romans", "News", "Sermons"]);
    expect(
      await refusal(db.admin.folders.parent({ id: series!.id, parent_id: 0 })),
    ).toMatch(/folders_parent_id_fkey/);

    // A folder that holds a folder or a page stays; emptied, it goes.
    expect(await db.admin.folders.delete({ id: sermons!.id })).toBe(0);
    expect(await db.admin.folders.delete({ id: series!.id })).toBe(0);
    await db.admin.content.delete({ id: document!.id });
    expect(await db.admin.folders.delete({ id: sermons!.id })).toBe(1);
    expect(await db.admin.folders.delete({ id: deep!.id })).toBe(1);
    expect(await db.admin.folders.delete({ id: series!.id })).toBe(1);
    expect(await db.admin.folders.delete({ id: twin!.id })).toBe(1);
    expect(await db.admin.folders.delete({ id: news!.id })).toBe(1);
    expect(await db.admin.folders.delete({ id: news!.id })).toBe(0);
    expect(await names()).toEqual([]);
  });
});

describe("the home page", () => {
  type Block = { id: string; type: string; payload: Record<string, unknown> };

  const home = async () =>
    (await db.pages.published.resolve.first({ path: "/" }))!;

  const blocks = async () =>
    (await home()).regions as unknown as { main: Block[] };

  const payload = async (id: string) =>
    (await blocks()).main.find((block) => block.id === id)?.payload;

  it("is the root of the pages: published, under the title and the description its table held", async () => {
    expect(await home()).toMatchObject({
      path: "/",
      parent_id: null,
      title: "Butte Bible Fellowship – The Church on Pillsbury Road",
      description: "A non-denominational local church in Chico, California.",
      kind: "stack",
      config: {},
    });
    const [root, ...rest] = await db.pages.tree();
    expect(rest.map((page) => page.path)).toEqual(["/about-us", "/events"]);
    // Written once since the preset made it: by the migration.
    expect(root).toMatchObject({
      id: (await home()).id,
      status: "published",
      kind: "stack",
      revision: 2,
    });
  });

  it("is a stack of four blocks, in the order the old layout drew them", async () => {
    expect(Object.keys(await blocks())).toEqual(["main"]);
    expect(
      (await blocks()).main.map((block) => [block.id, block.type]),
    ).toEqual([
      ["hero", "hero"],
      ["welcome", "prose"],
      ["week", "events"],
      ["sermons", "sermons"],
    ]);
    for (const block of (await blocks()).main) {
      expect(Object.keys(block).sort(), block.id).toEqual([
        "id",
        "payload",
        "type",
      ]);
    }
  });

  it("opens with the hero, its words as rich text, and the site's own picture named", async () => {
    expect(await payload("hero")).toEqual({
      // One line once, the highlight between asterisks: now emphasis.
      body: "<h1>Discover God’s <em>Love, Grace &amp; Truth</em></h1><p>Join us in connecting people to the life changing presence of Jesus Christ, and in the pursuit of His character.</p>",
      // No picture was uploaded: the one that stood in is the block's.
      image: { src: "/images/church.jpg", alt: "" },
      action: { label: "Learn More", to: "/about-us" },
    });
  });

  it("holds what was written as a document of HTML, the site's blocks among its elements", async () => {
    const { body, ...rest } = (await payload("welcome")) as { body: string };
    expect(rest).toEqual({});
    expect(body).toMatch(/^<h2>Welcome to Butte Bible Fellowship<\/h2><p>/);
    expect(body.endsWith("</div>")).toBe(true);
    // An attribute is named as HTML names it, not as the tree did.
    expect(body).not.toContain("dataDirective");
    expect(
      [...body.matchAll(/<div data-directive="([^"]+)">/g)].map(
        ([, name]) => name,
      ),
    ).toEqual(["invite-grid", "invite-card", "invite-card", "invite-card"]);
    expect(body).toContain(
      "<blockquote><p>“They devoted themselves to the apostles’ teaching and to fellowship … and to prayer.” <em>Acts 2:42</em></p></blockquote>",
    );
    expect(body).toContain("<h3>Curious about Christianity?</h3>");
  });

  it("lists the events of the week to come and the latest sermons, under words of its own", async () => {
    expect(await payload("week")).toEqual({
      heading: "Happening this week",
      days: 7,
      action: { label: "All events", to: "/events" },
    });
    expect(await payload("sermons")).toEqual({
      heading: "Recent sermons",
      limit: 3,
      action: { label: "See more sermons", to: "/sermons" },
    });
  });

  it("leaves no table of its own, and nothing of the migration's behind", async () => {
    expect(Object.keys(contract.tables)).not.toContain("home");
    await expect(
      db.build
        .selectFrom("home" as never)
        .selectAll()
        .execute(),
    ).rejects.toThrow(/relation "home" does not exist/);
    await expect(
      db.build
        .selectNoFrom((eb) => eb.fn("hast_html", [eb.val("{}")]).as("written"))
        .execute(),
    ).rejects.toThrow(/function hast_html\(.*\) does not exist/);
  });
});

describe("About Us", () => {
  type Block = { id: string; type: string; payload: Record<string, unknown> };

  const about = async () =>
    (await db.pages.published.resolve.first({ path: "/about-us" }))!;

  const blocks = async () =>
    (await about()).regions as unknown as { main: Block[] };

  const payload = async (id: string) =>
    (await blocks()).main.find((block) => block.id === id)?.payload;

  it("is a page under the root, at the address it had: published, listed, under the title and the description its table held", async () => {
    const home = await db.pages.published.resolve.first({ path: "/" });
    expect(await about()).toMatchObject({
      path: "/about-us",
      slug: "about-us",
      parent_id: home!.id,
      position: 0,
      nav: true,
      title: "About Us",
      description:
        "A clean canvas: passing the baton to a new generation of Christ followers.",
      kind: "stack",
      config: {},
    });
    const page = (await db.pages.tree()).find(
      (entry) => entry.path === "/about-us",
    );
    // Written once: by the migration that made it.
    expect(page).toMatchObject({ status: "published", revision: 1 });
  });

  it("is a stack of two blocks, in the order the old layout drew them", async () => {
    expect(Object.keys(await blocks())).toEqual(["main"]);
    expect(
      (await blocks()).main.map((block) => [block.id, block.type]),
    ).toEqual([
      ["header", "header"],
      ["body", "prose"],
    ]);
    for (const block of (await blocks()).main) {
      expect(Object.keys(block).sort(), block.id).toEqual([
        "id",
        "payload",
        "type",
      ]);
    }
  });

  it("opens with the header, the title and the description the page had", async () => {
    expect(await payload("header")).toEqual({
      title: "About Us",
      description:
        "A clean canvas: passing the baton to a new generation of Christ followers.",
    });
  });

  it("holds what was written as a document of HTML", async () => {
    const { body, ...rest } = (await payload("body")) as { body: string };
    expect(rest).toEqual({});
    expect(body).toMatch(/^<h1>Our Vision<\/h1><p>Modern wisdom says/);
    expect(body).toContain("<h1>Core Beliefs</h1>");
    expect(body).toContain("<h3>God the Father</h3>");
    expect(body).toContain("<li>a return to the cross</li>");
    expect(body).toContain("<em>imago dei</em>");
    expect(
      body.endsWith(
        "<p>Glorification delivers from the presence of sin</p></blockquote>",
      ),
    ).toBe(true);
  });

  it("leaves no table of its own, and nothing of the migration's behind", async () => {
    expect(Object.keys(contract.tables)).not.toContain("about");
    await expect(
      db.build
        .selectFrom("about" as never)
        .selectAll()
        .execute(),
    ).rejects.toThrow(/relation "about" does not exist/);
    await expect(
      db.build
        .selectNoFrom((eb) => eb.fn("hast_html", [eb.val("{}")]).as("written"))
        .execute(),
    ).rejects.toThrow(/function hast_html\(.*\) does not exist/);
  });
});

describe("the events page", () => {
  it("is a page under the root, at the address it had: published, listed, a header over the calendar of the events dataset", async () => {
    const home = await db.pages.published.resolve.first({ path: "/" });
    const events = await db.pages.published.resolve.first({ path: "/events" });
    expect(events).toMatchObject({
      path: "/events",
      slug: "events",
      parent_id: home!.id,
      position: 1,
      nav: true,
      title: "Events",
      description:
        "Our gatherings at 2255 Pillsbury Road. Everyone is welcome.",
      kind: "stack",
      config: {},
      regions: {
        main: [
          {
            id: "header",
            type: "header",
            payload: {
              title: "Events",
              description:
                "Our gatherings at 2255 Pillsbury Road. Everyone is welcome.",
            },
          },
          { id: "calendar", type: "calendar", payload: { dataset: "events" } },
        ],
      },
    });
  });
});

describe("admin.appearance", () => {
  it("writes the seeds, the patch they come to and the modifiers together, and the web reads the patch and the modifiers alone", async () => {
    const before = await db.admin.appearance.fetch.first();
    expect(before).toEqual({
      seeds: {},
      input: {},
      updated_at: expect.any(Date),
    });
    const seeds = { primary: "#7c3aed" };
    const patch = {
      tokens: {
        "primary-500": {
          colorSpace: "srgb",
          components: [0.5451, 0.36078, 0.96471],
          hex: "#8b5cf6",
        },
      },
    };
    const input = { color: "dark" };

    const updated = await db.admin.appearance.update.first({
      seeds,
      patch,
      input,
    });
    expect(updated?.updated_at).toBeInstanceOf(Date);
    expect(await db.admin.appearance.fetch.first()).toMatchObject({
      seeds,
      input,
    });
    expect(await db.web.appearance.fetch.first()).toEqual({ patch, input });

    // Put back, for the tests after this one.
    await db.admin.appearance.update({ seeds: {}, patch: {}, input: {} });
    expect(await db.web.appearance.fetch.first()).toEqual({
      patch: {},
      input: {},
    });
  });

  it("is one row, and no more", async () => {
    await expect(
      db.build.insertInto("appearance").defaultValues().execute(),
    ).rejects.toThrow(/appearance_pkey/);
  });
});

describe("admin.connect", () => {
  it("writes its metadata and what is written on it each on its own, which the web reads", async () => {
    const before = await db.admin.connect.fetch.first();
    expect(before?.updated_at).toBeInstanceOf(Date);
    const metadata = {
      title: "Find Us",
      description: null,
      address: "1 Main Street, Chico",
      phone: null,
      fax: null,
      email: null,
      hours: null,
    };

    const updated = await db.admin.connect.update.first(metadata);
    expect(updated?.updated_at).toBeInstanceOf(Date);
    expect(await db.web.connect.fetch.first()).toEqual({
      ...metadata,
      body: null,
    });

    const body = { type: "root", children: [] };
    const written = await db.admin.connect.body.first({ body });
    expect(written?.updated_at).toBeInstanceOf(Date);
    expect(await db.web.connect.fetch.first()).toEqual({ ...metadata, body });

    // Put back, for the tests after this one.
    const { updated_at: _, body: none, ...kept } = before!;
    await db.admin.connect.update(kept);
    await db.admin.connect.body({ body: none });
    expect(await db.web.connect.fetch.first()).toEqual({ ...kept, body: none });
  });

  it("needs an address, which its map is drawn from", async () => {
    const {
      updated_at: _,
      body: __,
      ...kept
    } = (await db.admin.connect.fetch.first())!;
    await expect(
      // @ts-expect-error: the address is required.
      db.admin.connect.update({ ...kept, address: null }),
    ).rejects.toThrow(/address/);
  });

  it("is one row, and no more", async () => {
    await expect(
      db.build
        .insertInto("connect")
        .values({ title: "Another", address: "Elsewhere" })
        .execute(),
    ).rejects.toThrow(/connect_pkey/);
  });
});

describe("a folder's totals", () => {
  const body = (value: string) => ({
    type: "root",
    children: [{ type: "text", value }],
  });

  /* What a folder's row keeps of all that is under it. */
  const kept = async (id: number) => {
    const row = (await db.admin.folders.fetch.first({ id }))!;
    return { size: row.size, count: row.count, at: row.updated_at.getTime() };
  };

  /* Puts folders' dates back, so that a change after it shows as one. */
  const LONG_AGO = new Date("2026-01-01T00:00:00Z");
  const age = (...ids: number[]) =>
    db.build
      .updateTable("folders")
      .set({ updated_at: LONG_AGO })
      .where("id", "in", ids)
      .execute();

  it("keeps each folder's size, count and date in step with every write under it, however deep", async () => {
    const a = (await db.admin.folders.create.first({ name: "Kept A" }))!.id;
    const b = (await db.admin.folders.create.first({ name: "Kept B" }))!.id;
    const inner = (await db.admin.folders.create.first({
      name: "Inner",
      parent_id: a,
    }))!.id;
    expect(await kept(a)).toMatchObject({ size: 0, count: 1 });
    expect(await kept(b)).toMatchObject({ size: 0, count: 0 });
    await age(a, b, inner);

    // A document written in a folder under it: counted where it is filed,
    // and its bytes in every folder above.
    const page = (await db.admin.content.create.first({
      slug: "kept-page",
      title: "Kept page",
      folder_id: inner,
    }))!.id;
    expect(await kept(inner)).toMatchObject({ size: 0, count: 1 });
    expect(await kept(a)).toMatchObject({ size: 0, count: 1 });
    const written = (await db.admin.content.body.first({
      id: page,
      body: body("Kept in step."),
    }))!;
    expect(written.size).toBeGreaterThan(0);
    expect(await kept(inner)).toEqual({
      size: written.size,
      count: 1,
      at: written.updated_at.getTime(),
    });
    expect(await kept(a)).toEqual({
      size: written.size,
      count: 1,
      at: written.updated_at.getTime(),
    });
    // A folder beside them is as it was.
    expect(await kept(b)).toEqual({
      size: 0,
      count: 0,
      at: LONG_AGO.getTime(),
    });

    // Written again, longer and then shorter: the difference alone.
    const longer = (await db.admin.content.body.first({
      id: page,
      body: body("Kept in step, and at more length."),
    }))!;
    expect((await kept(a)).size).toBe(longer.size);
    const metadata = await db.admin.content.update.first({
      id: page,
      slug: "kept-page",
      title: "Kept page, retitled",
    });
    expect(await kept(a)).toEqual({
      size: longer.size,
      count: 1,
      at: metadata!.updated_at.getTime(),
    });

    // Filed elsewhere, the page keeps its own date, and both folders are
    // changed by it: one gives up what the other takes on.
    await age(a, b, inner);
    await db.admin.content.folder({ id: page, folder_id: b });
    expect(await kept(inner)).toMatchObject({ size: 0, count: 0 });
    expect(await kept(a)).toMatchObject({ size: 0, count: 1 });
    expect(await kept(b)).toMatchObject({ size: longer.size, count: 1 });
    for (const id of [a, b, inner]) {
      expect((await kept(id)).at, String(id)).toBeGreaterThan(
        LONG_AGO.getTime(),
      );
    }
    expect(
      (await db.admin.content.fetch.first({ id: page }))!.updated_at,
    ).toEqual(metadata!.updated_at);

    // To the top, and back under a folder: the top keeps no total.
    await db.admin.content.folder({ id: page });
    expect(await kept(b)).toMatchObject({ size: 0, count: 0 });
    await db.admin.content.folder({ id: page, folder_id: inner });
    expect(await kept(a)).toMatchObject({ size: longer.size, count: 1 });

    // A folder moved takes all it holds with it.
    await db.admin.folders.parent({ id: inner, parent_id: b });
    expect(await kept(a)).toMatchObject({ size: 0, count: 0 });
    expect(await kept(b)).toMatchObject({ size: longer.size, count: 1 });
    expect(await kept(inner)).toMatchObject({ size: longer.size, count: 1 });
    // One refused, into itself, moves nothing.
    await db.admin.folders.parent({ id: b, parent_id: inner });
    expect(await kept(b)).toMatchObject({ size: longer.size, count: 1 });

    // Renamed, a folder changes the one it is inside, and no size.
    const renamed = await db.admin.folders.update.first({
      id: inner,
      name: "Innermost",
    });
    expect(await kept(b)).toEqual({
      size: longer.size,
      count: 1,
      at: renamed!.updated_at.getTime(),
    });

    // The list reads the same rows.
    expect(
      (await db.admin.folders.list({ direction: "desc", sort: "size" }))
        .filter((row) => [a, b].includes(row.id))
        .map((row) => [row.id, row.size, row.count]),
    ).toEqual([
      [b, longer.size, 1],
      [a, 0, 0],
    ]);

    // Removed, a document is no longer in what was above it, which is
    // changed by its going; and so a folder.
    await age(b);
    await db.admin.content.delete({ id: page });
    expect(await kept(inner)).toMatchObject({ size: 0, count: 0 });
    expect(await kept(b)).toMatchObject({ size: 0, count: 1 });
    expect((await kept(b)).at).toBeGreaterThan(LONG_AGO.getTime());
    expect(await db.admin.folders.delete({ id: inner })).toBe(1);
    expect(await kept(b)).toMatchObject({ size: 0, count: 0 });
    expect(await db.admin.folders.delete({ id: a })).toBe(1);
    expect(await db.admin.folders.delete({ id: b })).toBe(1);
  });
});

describe("the content's paths", () => {
  /* The folders a path's names find, the top's first, by how deep each is. */
  const walk = (...path: string[]) =>
    db.admin.folders.walk({ path: JSON.stringify(path) });

  it("walks a path of names from the top, as far down as it holds", async () => {
    const notes = await db.admin.folders.create.first({ name: "Sermon notes" });
    const romans = await db.admin.folders.create.first({
      name: "Romans",
      parent_id: notes!.id,
    });
    // A name is its own among the folders beside it alone: another Romans,
    // at the top, is another folder.
    const other = await db.admin.folders.create.first({ name: "Romans" });

    expect(await walk()).toEqual([]);
    expect(await walk("Sermon notes")).toEqual([{ depth: 1, id: notes!.id }]);
    expect(await walk("Sermon notes", "Romans")).toEqual([
      { depth: 1, id: notes!.id },
      { depth: 2, id: romans!.id },
    ]);
    expect(await walk("Romans")).toEqual([{ depth: 1, id: other!.id }]);

    // The walk stops at the first name no folder there has, and goes no
    // further: a folder under one that is not there is not found.
    expect(await walk("Sermon notes", "Galatians")).toEqual([
      { depth: 1, id: notes!.id },
    ]);
    expect(await walk("Galatians", "Romans")).toEqual([]);
    // A name is matched as it is written, its case with it.
    expect(await walk("sermon notes")).toEqual([]);

    await db.admin.folders.delete({ id: romans!.id });
    await db.admin.folders.delete({ id: other!.id });
    await db.admin.folders.delete({ id: notes!.id });
  });

  it("finds the document a path ends in, in the folder it is filed in", async () => {
    const folder = await db.admin.folders.create.first({ name: "Guides" });
    const filed = await db.admin.content.create.first({
      slug: "getting-started",
      title: "Getting started",
      folder_id: folder!.id,
    });
    const top = await db.admin.content.create.first({
      slug: "at-the-top",
      title: "At the top",
    });

    expect(
      await db.admin.content.locate.first({
        folder_id: folder!.id,
        slug: "getting-started",
      }),
    ).toEqual({ id: filed!.id, mime: ARTICLE });
    expect(await db.admin.content.locate.first({ slug: "at-the-top" })).toEqual(
      { id: top!.id, mime: ARTICLE },
    );
    // A document is found where it is filed, and nowhere else.
    expect(
      await db.admin.content.locate.first({ slug: "getting-started" }),
    ).toBeNull();
    expect(
      await db.admin.content.locate.first({
        folder_id: folder!.id,
        slug: "at-the-top",
      }),
    ).toBeNull();

    await db.admin.content.delete({ id: filed!.id });
    await db.admin.content.delete({ id: top!.id });
    await db.admin.folders.delete({ id: folder!.id });
  });

  it("refuses a folder's name that is no step of a path", async () => {
    for (const name of ["a/b", "/", "a\\b", "why?", "#1", "50%", ".", ".."]) {
      expect(await refusal(db.admin.folders.create({ name })), name).toMatch(
        /folders_name_step/,
      );
    }
    // A dot is no more than a letter anywhere else in a name, and what an
    // address reads as nothing else is free.
    const dotted = await db.admin.folders.create.first({
      name: "v1.2 ... one, two & more!",
    });
    expect(dotted).not.toBeNull();
    expect(
      await refusal(db.admin.folders.update({ id: dotted!.id, name: "a/b" })),
    ).toMatch(/folders_name_step/);
    await db.admin.folders.delete({ id: dotted!.id });
  });

  it("refuses a folder and a document beside one another the same name, whichever comes second", async () => {
    const folder = await db.admin.folders.create.first({ name: "guides" });
    const inside = await db.admin.folders.create.first({
      name: "inside",
      parent_id: folder!.id,
    });
    const document = await db.admin.content.create.first({
      slug: "handbook",
      title: "Handbook",
    });

    // A document written, or renamed, to where a folder answers.
    expect(
      await constraint(
        db.admin.content.create({ slug: "guides", title: "Guides" }),
      ),
    ).toBe("content_path_taken");
    expect(
      await constraint(
        db.admin.content.update({
          id: document!.id,
          slug: "guides",
          title: "Handbook",
        }),
      ),
    ).toBe("content_path_taken");

    // A folder made, or renamed, to where a document answers.
    expect(
      await constraint(db.admin.folders.create({ name: "handbook" })),
    ).toBe("folders_path_taken");
    expect(
      await constraint(
        db.admin.folders.update({ id: inside!.id, name: "handbook" }),
      ),
    ).not.toBe("folders_path_taken");
    expect(
      await constraint(
        db.admin.folders.update({ id: folder!.id, name: "handbook" }),
      ),
    ).toBe("folders_path_taken");

    // Under another folder the name is free: it is another path.
    await db.admin.folders.update({ id: inside!.id, name: "inside" });
    const nested = await db.admin.content.create.first({
      slug: "guides",
      title: "Guides",
      folder_id: folder!.id,
    });
    expect(nested).not.toBeNull();

    // And neither is moved to where the other answers: the document out to
    // the top, beside the folder of its name, nor a folder of the
    // document's name in beside it.
    expect(await constraint(db.admin.content.folder({ id: nested!.id }))).toBe(
      "content_path_taken",
    );
    const twin = await db.admin.folders.create.first({
      name: "handbook",
      parent_id: folder!.id,
    });
    expect(await constraint(db.admin.folders.parent({ id: twin!.id }))).toBe(
      "folders_path_taken",
    );

    // What is written on a document, which names nothing, is written still.
    expect(
      await db.admin.content.body.first({ id: nested!.id, body: null }),
    ).not.toBeNull();

    await db.admin.content.delete({ id: nested!.id });
    await db.admin.content.delete({ id: document!.id });
    await db.admin.folders.delete({ id: twin!.id });
    await db.admin.folders.delete({ id: inside!.id });
    await db.admin.folders.delete({ id: folder!.id });
  });
});

describe("admin.events", () => {
  /* The whole list, in the admin's own order: one page big enough. */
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
        children: [{ type: "text", value: "A morning on the grounds." }],
      },
    ],
  };

  const WEEKLY = [
    "adult-sunday-school",
    "fellowship-time",
    "worship-service",
    "mens-breakfast-bible-study",
    "womens-bible-study",
    "stamp-ministry",
    "prayer-meeting",
    "volunteer-work-fellowship",
  ];

  it("creates a one-off, which the web lists as upcoming, and writes its picture and what is said of it each on its own", async () => {
    const created = await db.admin.events.create.first({
      slug: "christmas-eve",
      title: "Christmas Eve Service",
      date: "2026-12-24",
      recurring: false,
      start: "18:00",
    });
    expect(created?.created_at).toBeInstanceOf(Date);
    const id = created!.id;

    // An event is created without a picture or a body: each is set on its own.
    expect(await db.admin.events.fetch.first({ id })).toMatchObject({
      summary: null,
      body: null,
      image: null,
      date: "2026-12-24",
      recurring: false,
      weeks: null,
      end_time: null,
    });
    expect(await db.admin.events.fetch.first({ id })).not.toHaveProperty(
      "status",
    );

    expect(await db.web.events.upcoming({ from: "2026-12-01" })).toEqual([
      expect.objectContaining({
        slug: "christmas-eve",
        date: "2026-12-24",
        start_time: "18:00:00",
        end_time: null,
      }),
    ]);
    expect(await db.web.events.upcoming({ from: "2026-12-25" })).toEqual([]);
    expect(
      (await db.web.events.list({ from: "2026-12-01" })).map((e) => e.slug),
    ).toEqual([...WEEKLY, "christmas-eve"]);
    expect(
      (await db.web.events.list({ from: "2026-12-25" })).map((e) => e.slug),
    ).toEqual(WEEKLY);

    const image = "https://cdn.example.com/events/christmas-eve.jpg";
    const pictured = await db.admin.events.image.first({ id, image });
    expect(pictured?.updated_at).toBeInstanceOf(Date);
    const written = await db.admin.events.body.first({ id, body: article });
    expect(written?.id).toBe(id);
    expect(await db.admin.events.image.first({ id: 0, image })).toBeNull();
    expect(
      await db.admin.events.body.first({ id: 0, body: article }),
    ).toBeNull();

    // An update replaces the details, and leaves the picture and the body.
    const updated = await db.admin.events.update.first({
      id,
      slug: "christmas-eve",
      title: "Advent Evening",
      summary: "An evening a week through Advent.",
      date: "2026-12-02",
      recurring: true,
      weeks: [1, 2, 3, 4],
      start: "18:00",
      end: "19:00",
    });
    expect(updated?.updated_at).toBeInstanceOf(Date);
    expect(await db.admin.events.fetch.first({ id })).toMatchObject({
      title: "Advent Evening",
      summary: "An evening a week through Advent.",
      body: article,
      image,
      date: "2026-12-02",
      recurring: true,
      weeks: [1, 2, 3, 4],
      end_time: "19:00:00",
    });
    expect(await db.web.events.upcoming({ from: "2026-12-01" })).toEqual([]);
    expect((await db.web.events.weekly()).map((event) => event.slug)).toContain(
      "christmas-eve",
    );
    expect(await db.web.events.fetch.first({ slug: "christmas-eve" })).toEqual(
      expect.objectContaining({ body: article, image }),
    );

    expect((await db.admin.events.image.first({ id, image: null }))?.id).toBe(
      id,
    );
    await db.admin.events.body({ id, body: null });
    expect(await db.admin.events.fetch.first({ id })).toMatchObject({
      body: null,
      image: null,
    });

    expect(await db.admin.events.delete({ id })).toBe(1);
    expect(await db.admin.events.fetch.first({ id })).toBeNull();
    expect(await db.admin.events.delete({ id })).toBe(0);
  });

  it("lists a page of the events, searched, filtered and sorted", async () => {
    const tz = "America/Los_Angeles";
    const page = { size: 25, offset: 0, tz, direction: "asc" };
    const today = new Intl.DateTimeFormat("en-CA", {
      timeZone: tz,
      dateStyle: "short",
    }).format(new Date());
    const slugs = async (
      search: Partial<Parameters<typeof db.admin.events.list>[0]>,
    ) =>
      (await db.admin.events.list({ ...page, ...search })).map(
        (row) => row.slug,
      );

    const created = await db.admin.events.create.first({
      slug: "harvest-supper",
      title: "Harvest Supper",
      summary: "Bring gloves",
      date: "2026-10-17",
      recurring: false,
      start: "08:00",
    });
    const id = created!.id;
    await db.admin.events.body({ id, body: article });
    await db.admin.events.image({
      id,
      image: "https://cdn.example.com/events/harvest-supper.jpg",
    });

    // The admin's own order: the recurring ones Sunday first, then the
    // one-offs by date. Every row carries the whole count.
    const list = await db.admin.events.list(page);
    expect(list.map((row) => row.slug)).toEqual([...WEEKLY, "harvest-supper"]);
    expect(list.map((row) => row.total)).toEqual(Array(9).fill(9));
    expect(list[8]).toMatchObject({
      id,
      body: article,
      date: "2026-10-17",
      recurring: false,
      start_time: "08:00:00",
    });
    expect(list[8]).not.toHaveProperty("search");

    // A page is `size` rows from `offset`.
    expect(await slugs({ size: 2, offset: 2 })).toEqual(WEEKLY.slice(2, 4));
    expect(
      (await db.admin.events.list({ ...page, size: 2, offset: 8 })).map(
        (row) => row.total,
      ),
    ).toEqual([9]);
    expect(await slugs({ size: 2, offset: 10 })).toEqual([]);

    // The days a calendar shows: a one-off whose date is among them, and
    // each recurring event that has begun by the last of them.
    expect(
      await slugs({ held_from: "2026-10-01", held_to: "2026-10-31" }),
    ).toEqual([...WEEKLY, "harvest-supper"]);
    expect(
      await slugs({ held_from: "2026-11-01", held_to: "2026-11-30" }),
    ).toEqual(WEEKLY);
    expect(
      await slugs({ held_from: "2025-12-01", held_to: "2025-12-31" }),
    ).toEqual([]);
    expect(
      await slugs({
        held_from: "2026-10-01",
        held_to: "2026-10-31",
        recurring_is: false,
      }),
    ).toEqual(["harvest-supper"]);

    // The free text is looked for in the title, the slug, the summary and
    // the text of the body, as typed.
    expect(await slugs({ q: "HARVEST SUPPER" })).toEqual(["harvest-supper"]);
    expect(await slugs({ q: "gloves" })).toEqual(["harvest-supper"]);
    expect(await slugs({ q: "morning on the grounds" })).toEqual([
      "harvest-supper",
    ]);
    expect(await slugs({ q: "mens-breakfast" })).toEqual([
      "mens-breakfast-bible-study",
    ]);
    expect(await slugs({ q: "cdn.example.com" })).toEqual([]);
    expect(await slugs({ q: "%" })).toEqual([]);
    expect(await slugs({ q: "_" })).toEqual([]);
    // Near enough finds an event too: a misspelling, but not another word.
    expect(await slugs({ q: "Harvst Suppr" })).toEqual(["harvest-supper"]);
    expect(await slugs({ q: "Zeppelin" })).toEqual([]);

    // Whether an event recurs, and the day of the week its date falls on.
    expect(await slugs({ recurring_is: false })).toEqual(["harvest-supper"]);
    expect(await slugs({ recurring_not: false })).toEqual(WEEKLY);
    expect(await slugs({ recurring_is: true })).toEqual(WEEKLY);
    expect(await slugs({ day_is: "tuesday" })).toEqual(WEEKLY.slice(3, 6));
    expect(await slugs({ day_is: "saturday" })).toEqual(["harvest-supper"]);
    expect(await slugs({ day_not: "sunday" })).toEqual([
      ...WEEKLY.slice(3),
      "harvest-supper",
    ]);
    expect(await slugs({ day_is: "thursday", day_not: "thursday" })).toEqual(
      [],
    );

    // A text column held or not, whatever the case, or whether it is
    // filled in; and the text it carries, or does not, starts or ends with.
    expect(await slugs({ title_is: "harvest supper" })).toEqual([
      "harvest-supper",
    ]);
    expect(await slugs({ title_is: "harvest" })).toEqual([]);
    expect(await slugs({ title_not: "Harvest Supper" })).toEqual(WEEKLY);
    expect(await slugs({ image_is: "present" })).toEqual(["harvest-supper"]);
    expect(await slugs({ image_not: "missing" })).toEqual(["harvest-supper"]);
    expect(await slugs({ image_is: "missing" })).toEqual(WEEKLY);
    // A column left empty is not what it does not hold or carry.
    expect(await slugs({ image_not_contains: "cdn" })).toEqual(WEEKLY);
    expect(await slugs({ title_contains: "BIBLE" })).toEqual([
      "mens-breakfast-bible-study",
      "womens-bible-study",
    ]);
    expect(await slugs({ title_contains: "%" })).toEqual([]);
    expect(await slugs({ slug_starts_with: "harvest" })).toEqual([
      "harvest-supper",
    ]);
    expect(await slugs({ slug_ends_with: "-STUDY" })).toEqual([
      "mens-breakfast-bible-study",
      "womens-bible-study",
    ]);
    expect(await slugs({ summary_starts_with: "We gather" })).toEqual([
      "worship-service",
    ]);
    expect(await slugs({ image_ends_with: ".jpg" })).toEqual([
      "harvest-supper",
    ]);
    expect(
      await slugs({ title_contains: "study", slug_starts_with: "womens" }),
    ).toEqual(["womens-bible-study"]);

    // The date an event is held, as written.
    expect(await slugs({ date_on: "2026-10-17" })).toEqual(["harvest-supper"]);
    expect(await slugs({ date_before: "2026-01-06" })).toEqual(
      WEEKLY.slice(0, 3),
    );
    expect(await slugs({ date_after: "2026-10-17" })).toEqual([]);
    expect(await slugs({ date_on_or_after: "2026-10-17" })).toEqual([
      "harvest-supper",
    ]);
    expect(await slugs({ date_on_or_before: "2026-01-04" })).toEqual(
      WEEKLY.slice(0, 3),
    );
    expect(
      await slugs({
        date_on_or_after: "2026-10-01",
        date_on_or_before: "2026-10-31",
      }),
    ).toEqual(["harvest-supper"]);

    // The day an event was changed or added, in the time zone given.
    expect(await slugs({ created_on: today })).toHaveLength(9);
    expect(await slugs({ updated_before: today })).toEqual([]);
    expect(await slugs({ updated_after: today })).toEqual([]);
    expect(await slugs({ created_on_or_after: today })).toHaveLength(9);
    expect(await slugs({ updated_on_or_before: today })).toHaveLength(9);

    // The sort asked for, a null last either way, then the admin's order.
    expect(await slugs({ sort: "title" })).toEqual([
      "adult-sunday-school",
      "fellowship-time",
      "harvest-supper",
      "mens-breakfast-bible-study",
      "prayer-meeting",
      "stamp-ministry",
      "volunteer-work-fellowship",
      "womens-bible-study",
      "worship-service",
    ]);
    expect((await slugs({ sort: "slug", direction: "desc" }))[0]).toBe(
      "worship-service",
    );
    expect((await slugs({ sort: "recurring" }))[0]).toBe("harvest-supper");
    expect(await slugs({ sort: "recurring", direction: "desc" })).toEqual([
      ...WEEKLY,
      "harvest-supper",
    ]);
    // By day, the week runs Sunday to Saturday, whatever the date.
    expect(await slugs({ sort: "day", direction: "desc" })).toEqual([
      "harvest-supper",
      "prayer-meeting",
      "volunteer-work-fellowship",
      "mens-breakfast-bible-study",
      "womens-bible-study",
      "stamp-ministry",
      "adult-sunday-school",
      "fellowship-time",
      "worship-service",
    ]);
    expect((await slugs({ sort: "date", direction: "desc" }))[0]).toBe(
      "harvest-supper",
    );
    expect((await slugs({ sort: "date" })).slice(0, 3)).toEqual(
      WEEKLY.slice(0, 3),
    );
    expect((await slugs({ sort: "start_time" })).slice(0, 2)).toEqual([
      "mens-breakfast-bible-study",
      "harvest-supper",
    ]);
    expect((await slugs({ sort: "start_time", direction: "desc" }))[0]).toBe(
      "stamp-ministry",
    );
    expect((await slugs({ sort: "created_at", direction: "desc" }))[0]).toBe(
      "harvest-supper",
    );
    // A column the query does not sort by is no sort: the admin's order.
    expect(await slugs({ sort: "body" })).toEqual([
      ...WEEKLY,
      "harvest-supper",
    ]);

    // Without a sort, a search lists the nearest first: the event the text
    // is in before one it is only near, though the order would differ.
    const near = await db.admin.events.create.first({
      slug: "a-harvest",
      title: "Harvest Suppr",
      date: "2026-01-04",
      recurring: true,
      start: "06:00",
    });
    expect(await slugs({ q: "Harvest Supper" })).toEqual([
      "harvest-supper",
      "a-harvest",
    ]);
    expect(await slugs({ q: "Harvest Supper", sort: "slug" })).toEqual([
      "a-harvest",
      "harvest-supper",
    ]);
    expect(await db.admin.events.delete({ id: near!.id })).toBe(1);

    // The search text keeps in step with what is written.
    await db.admin.events.update({
      id,
      slug: "harvest-supper",
      title: "Orchard Cleanup",
      date: "2026-10-17",
      recurring: false,
      start: "08:00",
    });
    await db.admin.events.body({ id, body: null });
    expect(await slugs({ q: "gloves" })).toEqual([]);
    expect(await slugs({ q: "morning on the grounds" })).toEqual([]);
    expect(await slugs({ q: "orchard cleanup" })).toEqual(["harvest-supper"]);

    expect(await db.admin.events.delete({ id })).toBe(1);
    expect(await slugs({})).toEqual(WEEKLY);
  });

  it("creates a recurring event, with null weeks meaning every week, listed by the day of the week of its date", async () => {
    const every = await db.admin.events.create.first({
      slug: "choir",
      title: "Choir Practice",
      // A Monday, months after the seeds' week: the day is what orders it.
      date: "2026-06-08",
      recurring: true,
      start: "19:00",
      end: "20:30",
    });
    expect(await db.admin.events.fetch.first({ id: every!.id })).toMatchObject({
      date: "2026-06-08",
      recurring: true,
      weeks: null,
    });

    const some = await db.admin.events.create.first({
      slug: "youth-group",
      title: "Youth Group",
      date: "2026-01-09",
      recurring: true,
      weeks: [2, 4],
      start: "18:30",
    });
    expect(await db.admin.events.fetch.first({ id: some!.id })).toMatchObject({
      weeks: [2, 4],
      end_time: null,
    });

    const ordered = [
      "adult-sunday-school",
      "fellowship-time",
      "worship-service",
      "choir",
      "mens-breakfast-bible-study",
      "womens-bible-study",
      "stamp-ministry",
      "prayer-meeting",
      "volunteer-work-fellowship",
      "youth-group",
    ];
    const list = await db.admin.events.list(all);
    expect(list.map((event) => event.slug)).toEqual(ordered);
    expect((await db.web.events.weekly()).map((e) => e.slug)).toEqual(ordered);
    expect(
      (await db.web.events.list({ from: "2026-01-01" })).map((e) => e.slug),
    ).toEqual(ordered);

    // A recurring event is held from its date on: a calendar's days before
    // it leave it out.
    const held = async (held_from: string, held_to: string) =>
      (await db.admin.events.list({ ...all, held_from, held_to })).map(
        (event) => event.slug,
      );
    expect(await held("2026-03-01", "2026-04-04")).toEqual(
      ordered.filter((slug) => slug !== "choir"),
    );
    expect(await held("2026-05-31", "2026-07-04")).toEqual(ordered);

    expect(await db.admin.events.delete({ id: every!.id })).toBe(1);
    expect(await db.admin.events.delete({ id: some!.id })).toBe(1);
  });

  it("refuses what the schema rules out", async () => {
    const base = {
      slug: "bad",
      title: "Bad",
      date: "2026-12-24",
      recurring: false,
      start: "10:00",
    };
    expect(
      await refusal(db.admin.events.create({ ...base, weeks: [1] })),
    ).toMatch(/events_weeks_recur/);
    expect(
      await refusal(
        db.admin.events.create({ ...base, recurring: true, weeks: [6] }),
      ),
    ).toMatch(/events_weeks_range/);
    expect(
      await refusal(db.admin.events.create({ ...base, end: "09:00" })),
    ).toMatch(/events_end_after_start/);
    expect(
      await refusal(
        db.admin.events.create({ ...base, slug: "worship-service" }),
      ),
    ).toMatch(/events_slug_key/);
  });
});

describe("admin.sermons", () => {
  const sermon = {
    slug: "faith-and-works",
    title: "Faith & Works",
    speaker: "Pastor Name",
    video: "abc123",
    date: "2026-10-04",
    status: "published" as const,
  };

  /* Every part of a batch's search left out: null. */
  const NO_SERMON_SEARCH = {
    q: null as string | null,
    status_is: null as "draft" | "published" | "archived" | null,
    status_not: null as "draft" | "published" | "archived" | null,
    ...(Object.fromEntries(
      [
        ...["title", "speaker", "summary"].flatMap((column) =>
          [
            "contains",
            "not_contains",
            "starts_with",
            "ends_with",
            "is",
            "not",
          ].map((operator) => `${column}_${operator}`),
        ),
        ...["before", "after", "on", "on_or_after", "on_or_before"].map(
          (operator) => `date_${operator}`,
        ),
      ].map((name) => [name, null]),
    ) as Record<
      | `${"title" | "speaker" | "summary"}_${"contains" | "not_contains" | "starts_with" | "ends_with" | "is" | "not"}`
      | `date_${"before" | "after" | "on" | "on_or_after" | "on_or_before"}`,
      string | null
    >),
  };

  it("creates, reads, updates and deletes a sermon", async () => {
    const created = await db.admin.sermons.create.first(sermon);
    expect(created?.slug).toBe("faith-and-works");
    expect(created?.created_at).toBeInstanceOf(Date);
    const id = created!.id;

    expect(await db.admin.sermons.fetch.first({ id })).toMatchObject({
      speaker: "Pastor Name",
      summary: null,
      body: null,
      image: null,
      video: "abc123",
      date: "2026-10-04",
      status: "published",
    });

    const updated = await db.admin.sermons.update.first({
      ...sermon,
      id,
      title: "Faith and Works",
      speaker: null,
      summary: "James 2, and what faith does.",
      body: "## James 2\n\nWhat faith does.",
      image: "https://cdn.example.com/sermons/faith-and-works.jpg",
      video: null,
      date: "2026-10-11",
    });
    expect(updated?.updated_at).toBeInstanceOf(Date);
    expect(await db.admin.sermons.fetch.first({ id })).toMatchObject({
      title: "Faith and Works",
      speaker: null,
      summary: "James 2, and what faith does.",
      body: "## James 2\n\nWhat faith does.",
      image: "https://cdn.example.com/sermons/faith-and-works.jpg",
      video: null,
      date: "2026-10-11",
    });

    expect(await db.admin.sermons.delete({ id })).toBe(1);
    expect(await db.admin.sermons.fetch.first({ id })).toBeNull();
    expect(await db.admin.sermons.delete({ id })).toBe(0);
  });

  it("lists the newest first, and the web as many as asked with no body", async () => {
    const older = await db.admin.sermons.create.first({
      ...sermon,
      slug: "older",
      video: "older1",
      body: "Older.",
      date: "2026-09-27",
    });
    const newer = await db.admin.sermons.create.first({
      ...sermon,
      slug: "newer",
      video: "newer1",
      date: "2026-10-04",
    });
    const later = await db.admin.sermons.create.first({
      ...sermon,
      slug: "later",
      video: null,
      date: "2026-10-11",
    });

    expect((await db.admin.sermons.list()).map((row) => row.slug)).toEqual([
      "later",
      "newer",
      "older",
    ]);
    const listed = await db.web.sermons.list({ limit: 5 });
    expect(listed.map((row) => row.slug)).toEqual(["later", "newer", "older"]);
    expect(listed[0]).not.toHaveProperty("body");
    expect(listed[0]).not.toHaveProperty("status");
    expect(listed[0]).toMatchObject({ video: null, date: "2026-10-11" });
    expect(await db.web.sermons.list({ limit: 2 })).toHaveLength(2);

    expect(await db.web.sermons.fetch.first({ slug: "older" })).toMatchObject({
      title: "Faith & Works",
      body: "Older.",
      video: "older1",
    });

    for (const row of [older, newer, later]) {
      expect(await db.admin.sermons.delete({ id: row!.id })).toBe(1);
    }
  });

  it("reads the sermons a batch at a time, each from after the one before, with no body", async () => {
    const made = [];
    for (const [slug, date] of [
      ["first", "2026-09-20"],
      ["second", "2026-09-27"],
      ["early", "2026-10-04"],
      ["late", "2026-10-04"],
    ] as const) {
      made.push(
        await db.admin.sermons.create.first({
          ...sermon,
          slug,
          video: slug,
          body: "Kept off the list.",
          date,
        }),
      );
    }

    const first = await db.admin.sermons.batch({
      ...NO_SERMON_SEARCH,
      after_date: null,
      after_id: null,
      size: 3,
    });
    // Of a day, the latest added leads.
    expect(first.map((row) => row.slug)).toEqual(["late", "early", "second"]);
    expect(first[0]).not.toHaveProperty("body");
    expect(first[0]).toMatchObject({
      status: "published",
      date: "2026-10-04",
      video: "late",
    });

    const last = first.at(-1)!;
    const rest = await db.admin.sermons.batch({
      ...NO_SERMON_SEARCH,
      after_date: last.date,
      after_id: last.id,
      size: 3,
    });
    expect(rest.map((row) => row.slug)).toEqual(["first"]);

    for (const row of made) {
      expect(await db.admin.sermons.delete({ id: row!.id })).toBe(1);
    }
  });

  it("searches the sermons a batch is of, by free text and by each filter, in the same order", async () => {
    const made = [];
    for (const row of [
      {
        slug: "grace",
        title: "Grace",
        speaker: null,
        summary: "Ephesians 2.",
        date: "2026-10-11",
        status: "draft" as const,
      },
      {
        slug: "faith",
        title: "Faith & Works",
        speaker: "Pastor Name",
        summary: "James 2.",
        date: "2026-10-04",
        status: "published" as const,
      },
      {
        slug: "hope",
        title: "Hope 100%",
        speaker: "Guest Speaker",
        summary: null,
        date: "2026-09-27",
        status: "archived" as const,
      },
    ]) {
      made.push(
        await db.admin.sermons.create.first({
          ...sermon,
          ...row,
          video: row.slug,
        }),
      );
    }
    const found = async (search: Partial<typeof NO_SERMON_SEARCH>) =>
      (
        await db.admin.sermons.batch({
          ...NO_SERMON_SEARCH,
          ...search,
          after_date: null,
          after_id: null,
          size: 10,
        })
      ).map((row) => row.slug);

    expect(await found({})).toEqual(["grace", "faith", "hope"]);
    // The free text reads the title, the speaker and the summary, whatever the case.
    expect(await found({ q: "FAITH" })).toEqual(["faith"]);
    expect(await found({ q: "guest" })).toEqual(["hope"]);
    expect(await found({ q: "ephesians" })).toEqual(["grace"]);
    // What is typed is text, and no pattern.
    expect(await found({ q: "100%" })).toEqual(["hope"]);
    expect(await found({ q: "%" })).toEqual(["hope"]);
    expect(await found({ status_is: "draft" })).toEqual(["grace"]);
    expect(await found({ status_not: "draft" })).toEqual(["faith", "hope"]);
    expect(await found({ title_starts_with: "fa" })).toEqual(["faith"]);
    expect(await found({ title_not_contains: "works" })).toEqual([
      "grace",
      "hope",
    ]);
    expect(await found({ speaker_is: "missing" })).toEqual(["grace"]);
    expect(await found({ speaker_is: "present" })).toEqual(["faith", "hope"]);
    expect(await found({ speaker_is: "pastor name" })).toEqual(["faith"]);
    expect(await found({ speaker_not: "Pastor Name" })).toEqual([
      "grace",
      "hope",
    ]);
    expect(await found({ summary_ends_with: "2." })).toEqual([
      "grace",
      "faith",
    ]);
    expect(await found({ date_on: "2026-10-04" })).toEqual(["faith"]);
    expect(await found({ date_before: "2026-10-04" })).toEqual(["hope"]);
    expect(await found({ date_after: "2026-10-04" })).toEqual(["grace"]);
    expect(
      await found({
        date_on_or_after: "2026-10-01",
        date_on_or_before: "2026-10-04",
      }),
    ).toEqual(["faith"]);
    // Every part of a search narrows it.
    expect(await found({ q: "2", status_not: "draft" })).toEqual(["faith"]);

    // A cursor holds under a search: the batch after it is of the same search.
    const [first] = await db.admin.sermons.batch({
      ...NO_SERMON_SEARCH,
      status_not: "published",
      after_date: null,
      after_id: null,
      size: 1,
    });
    expect(first?.slug).toBe("grace");
    const rest = await db.admin.sermons.batch({
      ...NO_SERMON_SEARCH,
      status_not: "published",
      after_date: first!.date,
      after_id: first!.id,
      size: 5,
    });
    expect(rest.map((row) => row.slug)).toEqual(["hope"]);

    for (const row of made) {
      expect(await db.admin.sermons.delete({ id: row!.id })).toBe(1);
    }
  });

  it("imports the recordings it does not hold, each published, and leaves the ones it does", async () => {
    const held = await db.admin.sermons.create.first(sermon);
    const entries = [
      {
        video: "abc123",
        slug: "renamed",
        fallback: "renamed-abc123",
        title: "Renamed on YouTube",
        summary: null,
        date: "2026-10-04",
      },
      {
        video: "new001",
        slug: "faith-and-works",
        fallback: "faith-and-works-new001",
        title: "Faith & Works",
        speaker: "Guest Speaker",
        summary: "James 2, again.",
        date: "2026-10-11",
      },
      {
        video: "new002",
        slug: "grace",
        fallback: "grace-new002",
        title: "Grace",
        summary: null,
        date: "2026-10-18",
      },
    ];

    // Written out as JSON, as the admin hands them over: a list given as
    // it is would reach Postgres as an array, which is not JSON.
    const json = JSON.stringify(entries);
    const added = await db.admin.sermons.import({ entries: json });
    // The video held is left out, and a slug taken gives way to its fallback.
    expect(added.map((row) => [row.video, row.slug])).toEqual([
      ["new001", "faith-and-works-new001"],
      ["new002", "grace"],
    ]);
    expect(await db.admin.sermons.fetch.first({ id: held!.id })).toMatchObject({
      title: "Faith & Works",
      slug: "faith-and-works",
    });
    expect(
      await db.admin.sermons.fetch.first({ id: added[0]!.id }),
    ).toMatchObject({
      title: "Faith & Works",
      summary: "James 2, again.",
      speaker: "Guest Speaker",
      date: "2026-10-11",
      // No status is written: a sermon is published unless told otherwise.
      status: "published",
    });
    // What an entry leaves out is left empty.
    expect(
      await db.admin.sermons.fetch.first({ id: added[1]!.id }),
    ).toMatchObject({ speaker: null, summary: null, image: null });
    // Each is on the site at once, beside the one held.
    expect(await db.web.sermons.list({ limit: 5 })).toHaveLength(3);

    // Asked again, nothing is new.
    expect(await db.admin.sermons.import({ entries: json })).toEqual([]);
    expect(await db.admin.sermons.import({ entries: "[]" })).toEqual([]);

    for (const row of [held!, ...added]) {
      expect(await db.admin.sermons.delete({ id: row.id })).toBe(1);
    }
  });

  it("keeps a draft or an archived sermon off the site", async () => {
    const draft = await db.admin.sermons.create.first({
      ...sermon,
      slug: "draft",
      video: null,
      status: "draft",
    });
    const archived = await db.admin.sermons.create.first({
      ...sermon,
      slug: "archived",
      video: null,
      status: "archived",
    });

    expect(await db.admin.sermons.list()).toHaveLength(2);
    expect(await db.web.sermons.list({ limit: 5 })).toEqual([]);
    expect(await db.web.sermons.fetch.first({ slug: "draft" })).toBeNull();

    await db.admin.sermons.update({
      ...sermon,
      id: draft!.id,
      slug: "draft",
      video: null,
    });
    expect(await db.web.sermons.fetch.first({ slug: "draft" })).toMatchObject({
      title: "Faith & Works",
    });

    expect(await db.admin.sermons.delete({ id: draft!.id })).toBe(1);
    expect(await db.admin.sermons.delete({ id: archived!.id })).toBe(1);
  });

  it("refuses a slug or a video already taken", async () => {
    const created = await db.admin.sermons.create.first(sermon);
    expect(
      await refusal(db.admin.sermons.create({ ...sermon, video: "other" })),
    ).toMatch(/sermons_slug_key/);
    expect(
      await refusal(db.admin.sermons.create({ ...sermon, slug: "other" })),
    ).toMatch(/sermons_video_key/);
    const unrecorded = await db.admin.sermons.create.first({
      ...sermon,
      slug: "unrecorded",
      video: null,
    });
    expect(unrecorded?.slug).toBe("unrecorded");
    expect(await db.admin.sermons.delete({ id: created!.id })).toBe(1);
    expect(await db.admin.sermons.delete({ id: unrecorded!.id })).toBe(1);
  });
});

describe("users", () => {
  const issuer = "https://accounts.google.com";
  const subject = "104958204857204857204";

  it("seeds the admin's two roles, an editor every scope of an admin but those over who may sign in", async () => {
    const [admin, editor] = await db.users.roles.list();
    expect([admin!.name, editor!.name]).toEqual(["admin", "editor"]);
    expect(admin!.scopes).toEqual([
      "content:read",
      "content:write",
      "events:read",
      "events:write",
      "pages:read",
      "pages:write",
      "people:read",
      "people:write",
      "roles:read",
      "roles:write",
      "sermons:read",
      "sermons:write",
      "settings:read",
      "settings:write",
      "site:read",
      "site:write",
      "users:read",
      "users:write",
      "views:read",
      "views:write",
    ]);
    expect(editor!.scopes).toEqual(
      admin!.scopes.filter(
        (scope) => scope !== null && !/^(users|roles):/.test(scope),
      ),
    );
  });

  it("seeds the first admin, who has yet to sign in", async () => {
    const [first] = await db.users.list();
    expect(first).toMatchObject({
      email: "alex@zoobz.io",
      roles: ["admin"],
      disabled_at: null,
    });
    expect(first!.scopes).toContain("users:write");
    expect(await db.identities.list({ id: first!.id })).toEqual([]);
  });

  it("adds a user by email and binds them to Google on first sign-in, with their role's scopes", async () => {
    const created = await db.users.create.first({
      email: "Pastor@Example.com",
    });
    const id = created!.id;
    expect(await db.users.assign.first({ id, role: "editor" })).toEqual({
      user_found: true,
      role_found: true,
    });
    expect(await db.identities.user.first({ issuer, subject })).toBeNull();

    expect(
      await db.identities.claim.first({
        issuer,
        subject,
        email: "pastor@example.com",
        meta: { name: "Pastor Name" },
      }),
    ).toEqual({ user_id: id });
    const signedIn = await db.identities.user.first({ issuer, subject });
    expect(signedIn).toMatchObject({ id, roles: ["editor"] });
    expect(signedIn!.scopes).toContain("views:write");
    expect(signedIn!.scopes).not.toContain("users:write");

    // The address handed to another account at Google takes no one over.
    expect(
      await db.identities.claim.first({
        issuer,
        subject: "other",
        email: "pastor@example.com",
        meta: {},
      }),
    ).toBeNull();

    expect(await db.users.delete({ id })).toBe(1);
    expect(await db.identities.user.first({ issuer, subject })).toBeNull();
  });

  it("claims no one for an email nobody added, and assigns no role the site does not have", async () => {
    expect(
      await db.identities.claim.first({
        issuer,
        subject,
        email: "stranger@example.com",
        meta: {},
      }),
    ).toBeNull();
    const created = await db.users.create.first({
      email: "office@example.com",
    });
    expect(
      await db.users.assign.first({ id: created!.id, role: "treasurer" }),
    ).toEqual({ user_found: true, role_found: false });
    expect(await db.users.delete({ id: created!.id })).toBe(1);
  });

  it("makes no second user of an email already added, whatever its case", async () => {
    const created = await db.users.create.first({ email: "twice@example.com" });
    expect(
      await db.users.create.first({ email: "TWICE@example.com" }),
    ).toBeNull();
    expect(await db.users.delete({ id: created!.id })).toBe(1);
  });
});

describe("views", () => {
  const id = "0b1f4c4e-6f0a-4d0e-9a57-3f0c1c2d4e5f";
  const payload = {
    sorting: [{ id: "name", desc: true }],
    columnVisibility: { email: false },
    pageSize: 50,
    clauses: [{ kind: "filter", key: "role", op: "is", value: "elder" }],
  };
  let user: string;
  let other: string;

  beforeAll(async () => {
    const made = await Promise.all(
      ["views@example.com", "other@example.com"].map(
        async (email) => (await db.users.create.first({ email }))!.id,
      ),
    );
    user = made[0]!;
    other = made[1]!;
  });

  const names = async (of: string, surface = "people") =>
    (await db.views.list({ user: of, surface })).map((row) => row.name);

  it("saves a view under the id it comes with, and lists a user's own of one list", async () => {
    expect(await names(user)).toEqual([]);

    const saved = await db.views.save.first({
      id,
      user,
      surface: "people",
      name: "Elders",
      payload,
    });
    expect(saved).toMatchObject({ id, name: "Elders" });
    expect(saved?.payload).toEqual(payload);
    expect(saved?.created_at).toBeInstanceOf(Date);

    expect(await names(user)).toEqual(["Elders"]);
    expect(await names(user, "content")).toEqual([]);
    expect(await names(other)).toEqual([]);
  });

  it("saves over a view of the user's own: its name and its payload, and when it was changed", async () => {
    const saved = await db.views.save.first({
      id,
      user,
      surface: "people",
      name: "The elders",
      payload: { ...payload, pageSize: 10 },
    });
    expect(saved).toMatchObject({ id, name: "The elders" });
    expect(saved?.payload).toMatchObject({ pageSize: 10 });
    expect(saved!.updated_at.getTime()).toBeGreaterThanOrEqual(
      saved!.created_at.getTime(),
    );
    expect(await names(user)).toEqual(["The elders"]);
  });

  it("keeps an id to its user and its list: the same id elsewhere is another view", async () => {
    await db.views.save({
      id,
      user: other,
      surface: "people",
      name: "Mine",
      payload: {},
    });
    await db.views.save({
      id,
      user,
      surface: "content",
      name: "Pages",
      payload: {},
    });
    expect(await names(user)).toEqual(["The elders"]);
    expect(await names(other)).toEqual(["Mine"]);
    expect(await names(user, "content")).toEqual(["Pages"]);

    expect(await db.views.delete({ id, user: other, surface: "people" })).toBe(
      1,
    );
    expect(await db.views.delete({ id, user: other, surface: "people" })).toBe(
      0,
    );
    expect(await names(user)).toEqual(["The elders"]);
  });

  it("refuses a name or a list left empty, and a view of no user", async () => {
    const view = {
      id: "fresh",
      user,
      surface: "people",
      name: "Elders",
      payload,
    };
    expect(await refusal(db.views.save({ ...view, name: "" }))).toMatch(
      /views_name_check/,
    );
    expect(await refusal(db.views.save({ ...view, surface: "" }))).toMatch(
      /views_surface_check/,
    );
    expect(
      await refusal(
        db.views.save({
          ...view,
          user: "5d2a8a7e-2b1c-4c3d-8e9f-0a1b2c3d4e5f",
        }),
      ),
    ).toMatch(/views_user_id_fkey/);
  });

  it("removes a view, and every view of a user removed", async () => {
    expect(await db.views.delete({ id, user, surface: "people" })).toBe(1);
    expect(await names(user)).toEqual([]);
    expect(await names(user, "content")).toEqual(["Pages"]);

    for (const removed of [user, other]) {
      expect(await db.users.delete({ id: removed })).toBe(1);
    }
    expect(
      await db.build.selectFrom("views").selectAll().execute(),
    ).toHaveLength(0);
  });
});

describe("admin.pages", () => {
  const mark = async () => (await db.admin.pages.mark.first())?.version;

  it("moves the mark of the pages with a page made, written or removed, and leaves it where nothing is", async () => {
    const before = await mark();
    expect(before).toMatch(/^3:\d/);
    const home = await db.pages.tree.first();
    expect(await mark()).toBe(before);

    const made = await db.pages.create.first({
      parent: home!.id,
      slug: "marked",
      title: "Marked",
      description: null,
      nav: true,
      kind: "stack",
      config: "{}",
      regions: "{}",
    });
    const added = await mark();
    expect(added).toMatch(/^4:/);

    await db.pages.publish.first({ id: made!.id });
    const written = await mark();
    expect(written).not.toBe(added);

    await db.pages.delete.first({ id: made!.id });
    expect(await mark()).toMatch(/^3:/);
    expect(await mark()).not.toBe(written);
  });
});

describe("admin.changes", () => {
  const mark = async (surface: string) =>
    (await db.admin.changes.fetch.first({ surface }))?.version;

  it("counts every write to the people, a removal among them, and leaves the mark where nothing is written", async () => {
    const before = await mark("people");
    expect(before).toMatch(/^\d+$/);
    await db.admin.people.fetch.first({ id: 1 });
    expect(await mark("people")).toBe(before);

    const made = await db.admin.people.create.first({
      first_name: "Counted",
      last_name: "Person",
      role: "member",
      email: "counted@example.com",
    });
    const added = await mark("people");
    expect(BigInt(added!)).toBe(BigInt(before!) + 1n);

    await db.admin.people.photo.first({ id: made!.id, photo: null });
    const changed = await mark("people");
    expect(BigInt(changed!)).toBe(BigInt(added!) + 1n);

    expect(await db.admin.people.delete({ id: made!.id })).toBe(1);
    expect(BigInt((await mark("people"))!)).toBe(BigInt(changed!) + 1n);
  });

  it("counts the content's documents and its folders as one list, apart from the people", async () => {
    const people = await mark("people");
    const before = BigInt((await mark("content"))!);
    const folder = await db.admin.folders.create.first({ name: "Counted" });
    const made = BigInt((await mark("content"))!);
    expect(made).toBeGreaterThan(before);
    const page = await db.admin.content.create.first({
      slug: "counted",
      title: "Counted",
      folder_id: folder!.id,
    });
    const filed = BigInt((await mark("content"))!);
    expect(filed).toBeGreaterThan(made);
    await db.admin.content.delete({ id: page!.id });
    const removed = BigInt((await mark("content"))!);
    expect(removed).toBeGreaterThan(filed);
    await db.admin.folders.delete({ id: folder!.id });
    expect(BigInt((await mark("content"))!)).toBeGreaterThan(removed);
    expect(await mark("people")).toBe(people);
  });

  it("counts every write to the sermons, an import among them, apart from the rest", async () => {
    const people = await mark("people");
    const before = BigInt((await mark("sermons"))!);
    const [added] = await db.admin.sermons.import({
      entries: JSON.stringify([
        {
          video: "counted1",
          slug: "counted",
          fallback: "counted-counted1",
          title: "Counted",
          summary: null,
          date: "2026-10-04",
        },
      ]),
    });
    const imported = BigInt((await mark("sermons"))!);
    expect(imported).toBe(before + 1n);
    await db.admin.sermons.delete({ id: added!.id });
    expect(BigInt((await mark("sermons"))!)).toBe(imported + 1n);
    expect(await mark("people")).toBe(people);
  });

  it("keeps no count for a list that is none of its own", async () => {
    expect(await mark("events")).toBeUndefined();
  });
});

describe("roles", () => {
  type Scoped<R extends keyof typeof contract.roles> = Awaited<
    ReturnType<typeof makeTestBezoar<typeof contract, R>>
  >;
  let web: Scoped<"web">;
  let admin: Scoped<"admin">;

  beforeAll(async () => {
    [web, admin] = await Promise.all([
      makeTestBezoar(contract, {
        queries,
        migrations,
        seeds,
        roles,
        role: "web",
        database: { extensions: { fuzzystrmatch, pg_trgm } },
      }),
      makeTestBezoar(contract, {
        queries,
        migrations,
        seeds,
        roles,
        role: "admin",
        database: { extensions: { fuzzystrmatch, pg_trgm } },
      }),
    ]);
  });

  afterAll(() => Promise.all([web.close(), admin.close()]));

  it("carries a grant for each app", () => {
    expect(roles.map((grant) => grant.role)).toEqual(["admin", "web"]);
  });

  it("lets web read and admin do everything", () => {
    const names = Object.keys(contract.queries);
    expect(contract.roles.admin).toEqual(names);
    expect(contract.roles.web).toEqual(
      names.filter(
        (name) =>
          // Of what the preset brings, web has the reads of the pages: who
          // may sign in, and what each of them has saved, are the admin's.
          /^(admin\.)?pages\.(branch|fetch|mark|tree|published\.\w+)$/.test(
            name,
          ) ||
          // Of a folder, web reads its name and where it is, which is
          // all a walk of a path reads: its totals and its dates are not.
          name === "admin.folders.walk" ||
          (/^(admin|web)\./.test(name) &&
            !name.startsWith("admin.folders.") &&
            !name.startsWith("admin.changes.") &&
            // The people's private columns are not web's to read.
            !name.startsWith("admin.people.") &&
            /\.(batch|fetch|file|list|locate|upcoming|weekly)$/.test(name)),
      ),
    );
    expect(
      contract.roles.web.filter((name) => name.includes("pages.")),
    ).toEqual([
      "admin.pages.branch",
      "admin.pages.mark",
      "pages.fetch",
      "pages.published.resolve",
      "pages.published.tree",
      "pages.tree",
    ]);
  });

  it("reads the site as web", async () => {
    expect(await web.web.staff.list()).toHaveLength(3);
    expect(await web.web.events.weekly()).toHaveLength(8);
    expect(await web.web.content.list()).toHaveLength(0);
    expect(await web.web.connect.fetch()).toHaveLength(1);
    expect(await web.web.appearance.fetch()).toHaveLength(1);
  });

  it("reads the pages that are on the site as web, the home page and what it is made of among them", async () => {
    const tree = await web.pages.published.tree();
    expect(tree.map((page) => page.path)).toEqual([
      "/",
      "/about-us",
      "/events",
    ]);
    const home = await web.pages.published.resolve.first({ path: "/" });
    expect(home).toMatchObject({
      id: tree[0]!.id,
      title: "Butte Bible Fellowship – The Church on Pillsbury Road",
      kind: "stack",
    });
    expect(
      (home!.regions as unknown as { main: { id: string }[] }).main.map(
        (block) => block.id,
      ),
    ).toEqual(["hero", "welcome", "week", "sermons"]);
    expect(
      await web.pages.published.resolve.first({ path: "/nope" }),
    ).toBeNull();
  });

  it("refuses a write of the pages as web, by name and in the database", async () => {
    const home = await web.pages.published.resolve.first({ path: "/" });
    await expect(
      // @ts-expect-error: not a query of web.
      web.query("pages.unpublish", { id: home!.id }),
    ).rejects.toBeInstanceOf(ForbiddenQueryError);
    await expect(
      web.build.updateTable("pages").set({ title: "Gone" }).execute(),
    ).rejects.toThrow(/permission denied for table pages/);
    await expect(web.build.deleteFrom("pages").execute()).rejects.toThrow(
      /permission denied for table pages/,
    );
    expect(await web.pages.published.tree()).toHaveLength(3);
  });

  it("keeps a folder's totals as admin writes under it", async () => {
    const folder = await admin.admin.folders.create.first({ name: "Granted" });
    const page = await admin.admin.content.create.first({
      slug: "granted",
      title: "Granted",
      folder_id: folder!.id,
    });
    const written = await admin.admin.content.body.first({
      id: page!.id,
      body: { type: "root", children: [{ type: "text", value: "Kept." }] },
    });
    expect(
      await admin.admin.folders.fetch.first({ id: folder!.id }),
    ).toMatchObject({ size: written!.size, count: 1 });
    await admin.admin.content.delete({ id: page!.id });
    expect(await admin.admin.folders.delete({ id: folder!.id })).toBe(1);
  });

  it("counts what admin writes, and keeps the count from web", async () => {
    const mark = async () =>
      (await admin.admin.changes.fetch.first({ surface: "people" }))!.version;
    const before = await mark();
    const made = await admin.admin.people.create.first({
      first_name: "Granted",
      last_name: "Person",
      role: "member",
      email: "granted@example.com",
    });
    await admin.admin.people.delete({ id: made!.id });
    expect(BigInt(await mark())).toBe(BigInt(before) + 2n);
    await expect(
      // @ts-expect-error: not a query of web.
      web.query("admin.changes.fetch", { surface: "people" }),
    ).rejects.toBeInstanceOf(ForbiddenQueryError);
  });

  it("refuses a write as web, by name and in the database", async () => {
    await expect(
      // @ts-expect-error: not a query of web.
      web.query("admin.events.delete", { id: 1 }),
    ).rejects.toBeInstanceOf(ForbiddenQueryError);
    await expect(
      web.build
        .deleteFrom("events")
        .where("slug", "=", "prayer-meeting")
        .execute(),
    ).rejects.toThrow(/permission denied for table events/);
    expect(
      await web.web.events.fetch.first({ slug: "prayer-meeting" }),
    ).not.toBeNull();
  });

  it("lets web walk the folders to a file, by their names and no more of them", async () => {
    expect(
      await web.web.content.file.first({ path: JSON.stringify(["nope.pdf"]) }),
    ).toBeNull();
    expect(
      await web.build.selectFrom("folders").select(["id", "name"]).execute(),
    ).toEqual([]);
    await expect(
      web.build.selectFrom("folders").select("created_at").execute(),
    ).rejects.toThrow(/permission denied for table folders/);
    await expect(
      web.build.deleteFrom("folders").where("name", "=", "2026").execute(),
    ).rejects.toThrow(/permission denied for table folders/);
  });

  it("refuses a write of a page as web, by name and in the database", async () => {
    await expect(
      // @ts-expect-error: not a query of web.
      web.query("admin.content.delete", { id: 1 }),
    ).rejects.toBeInstanceOf(ForbiddenQueryError);
    await expect(
      web.build.deleteFrom("content").where("slug", "=", "welcome").execute(),
    ).rejects.toThrow(/permission denied for table content/);
    await expect(
      // @ts-expect-error: not a query of web.
      web.query("admin.connect.body", { body: null }),
    ).rejects.toBeInstanceOf(ForbiddenQueryError);
    await expect(
      web.build.updateTable("connect").set({ title: "Gone" }).execute(),
    ).rejects.toThrow(/permission denied for table connect/);
    expect(await web.web.connect.fetch.first()).toMatchObject({
      title: "Connect",
    });
  });

  it("lets admin change a page with a table of its own, and neither add nor remove it", async () => {
    expect(await admin.admin.connect.body.first({ body: null })).toMatchObject({
      updated_at: expect.any(Date),
    });
    await expect(admin.build.deleteFrom("connect").execute()).rejects.toThrow(
      /permission denied for table connect/,
    );
  });

  it("lets admin change how the site looks, and web only read it", async () => {
    await expect(
      // @ts-expect-error: not a query of web.
      web.query("admin.appearance.update", { seeds: {}, patch: {}, input: {} }),
    ).rejects.toBeInstanceOf(ForbiddenQueryError);
    await expect(
      web.build.updateTable("appearance").set({ input: "{}" }).execute(),
    ).rejects.toThrow(/permission denied for table appearance/);
    expect(
      await admin.admin.appearance.update.first({
        seeds: {},
        patch: {},
        input: {},
      }),
    ).toMatchObject({ updated_at: expect.any(Date) });
    await expect(
      admin.build.deleteFrom("appearance").execute(),
    ).rejects.toThrow(/permission denied for table appearance/);
  });

  it("keeps the users from web", async () => {
    await expect(
      // @ts-expect-error: not a query of web.
      web.query("users.list", {}),
    ).rejects.toBeInstanceOf(ForbiddenQueryError);
    await expect(
      web.build.selectFrom("users").selectAll().execute(),
    ).rejects.toThrow(/permission denied for table users/);
    await expect(
      web.build.selectFrom("user_access").selectAll().execute(),
    ).rejects.toThrow(/permission denied for view user_access/);
  });

  it("signs a user in and keeps their views as admin", async () => {
    const [first] = await admin.users.list();
    expect(first).toMatchObject({ email: "alex@zoobz.io", roles: ["admin"] });
    const view = { id: "granted", user: first!.id, surface: "people" };
    expect(
      await admin.views.save.first({ ...view, name: "Granted", payload: {} }),
    ).toMatchObject({ id: "granted" });
    expect(await admin.views.delete(view)).toBe(1);
  });

  it("keeps a person's private columns, and the members, from web", async () => {
    await expect(
      // @ts-expect-error: not a query of web.
      web.query("admin.people.fetch", { id: 1 }),
    ).rejects.toBeInstanceOf(ForbiddenQueryError);
    for (const column of ["address", "birthday"] as const) {
      await expect(
        web.build.selectFrom("people").select(column).execute(),
      ).rejects.toThrow(/permission denied for table people/);
    }
    await expect(
      web.build.selectFrom("people").selectAll().execute(),
    ).rejects.toThrow(/permission denied for table people/);
    expect(
      await web.build.selectFrom("people").select("name").execute(),
    ).toHaveLength(3);
  });

  it("writes as admin, with ids the database fills", async () => {
    const created = await admin.admin.people.create.first({
      first_name: "Office",
      last_name: "Name",
      role: "staff",
    });
    expect(created?.id).toBeGreaterThan(0);
    expect(
      await admin.admin.people.fetch.first({ id: created!.id }),
    ).toMatchObject({ name: "Office Name" });
    expect(await admin.admin.people.delete({ id: created!.id })).toBe(1);
  });
});
