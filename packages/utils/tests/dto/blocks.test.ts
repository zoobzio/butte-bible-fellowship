import type { ChurchEvent, Sermon } from "@bbf/schema/types";

import {
  cardsProps,
  eventsBlock,
  headerBlock,
  headerProps,
  heroBlock,
  heroProps,
  listProps,
  proseBlock,
  proseProps,
  sermonsBlock,
} from "@bbf/schema";
import { describe, expect, it } from "vitest";

import {
  toEventsProps,
  toHeaderProps,
  toHeroProps,
  toProseProps,
  toSermonsProps,
} from "../../src/dto/blocks";

const HERO = {
  tagline: "Discover God’s",
  highlight: "Love, Grace & Truth",
  description: "Join us on Sunday morning as we open the Bible together.",
  action: "Learn More",
  link: "/about-us",
  image: "/images/church.jpg",
};

const WORSHIP: ChurchEvent = {
  slug: "worship-service",
  title: "Worship Service",
  day: "sunday",
  start: "10:30",
  end: "11:45",
};

const SUNDAY_SCHOOL: ChurchEvent = {
  slug: "sunday-school",
  title: "Sunday School",
  day: "sunday",
  start: "09:00",
};

const PRAYER: ChurchEvent = {
  slug: "prayer-meeting",
  title: "Prayer Meeting",
  day: "wednesday",
  start: "18:30",
};

/** A Tuesday, and held once. */
const POTLUCK: ChurchEvent = {
  slug: "harvest-potluck",
  title: "Harvest Potluck",
  date: "2026-10-20",
  start: "12:30",
};

const EVENTS = [WORSHIP, PRAYER, POTLUCK, SUNDAY_SCHOOL];

const RECORDED: Sermon = {
  slug: "the-good-shepherd",
  title: "The Good Shepherd",
  speaker: "Jane Doe",
  video: "dQw4w9WgXcQ",
  date: "2026-10-18",
};

const PICTURED: Sermon = {
  slug: "faith-and-works",
  title: "Faith & Works",
  image: "https://cdn.example.com/sermons/faith-and-works.jpg",
  video: "abc123",
  date: "2026-10-04",
};

const UNRECORDED: Sermon = {
  slug: "a-clean-canvas",
  title: "A Clean Canvas",
  date: "2026-01-01",
};

describe("toHeroProps", () => {
  it("draws a hero as its heading, its highlight, its paragraph, its button and its picture", () => {
    const hero = toHeroProps(heroBlock.parse(HERO));
    expect(hero).toEqual({
      tagline: "Discover God’s",
      taglineHighlight: "Love, Grace & Truth",
      description: "Join us on Sunday morning as we open the Bible together.",
      action: { label: "Learn More", to: "/about-us" },
      // The picture says nothing: it is beside words that do.
      media: { src: "/images/church.jpg", alt: "" },
    });
    expect(heroProps.parse(hero)).toEqual(hero);
  });

  it("draws a hero of a heading alone as that, with no member for what it lacks", () => {
    const hero = toHeroProps({ tagline: "Welcome" });
    expect(hero).toEqual({ tagline: "Welcome" });
    expect(Object.keys(hero)).toEqual(["tagline"]);
  });

  it("takes a word left empty, or of spaces alone, as one left out", () => {
    expect(
      toHeroProps({
        tagline: "Welcome",
        highlight: "",
        description: "   ",
        action: "",
        link: "",
        image: "",
      }),
    ).toEqual({ tagline: "Welcome" });
  });

  it("trims the space about its words", () => {
    expect(
      toHeroProps({
        tagline: " Welcome ",
        highlight: " home ",
        description: "\tCome as you are.\n",
        action: " Visit ",
        link: "/connect",
      }),
    ).toEqual({
      tagline: "Welcome",
      taglineHighlight: "home",
      description: "Come as you are.",
      action: { label: "Visit", to: "/connect" },
    });
  });

  it("draws no button without both its words and where it leads", () => {
    expect(toHeroProps({ ...HERO, link: "" })).not.toHaveProperty("action");
    expect(toHeroProps({ ...HERO, link: undefined })).not.toHaveProperty(
      "action",
    );
    expect(toHeroProps({ ...HERO, action: "" })).not.toHaveProperty("action");
    expect(toHeroProps({ ...HERO, action: undefined })).not.toHaveProperty(
      "action",
    );
  });

  it("draws a picture kept elsewhere from its address", () => {
    expect(
      toHeroProps({ ...HERO, image: "https://cdn.example.com/hero.jpg" }).media,
    ).toEqual({ src: "https://cdn.example.com/hero.jpg", alt: "" });
  });
});

describe("toHeaderProps", () => {
  it("draws the title over what the page says of itself", () => {
    const header = toHeaderProps(
      headerBlock.parse({
        title: " About Us ",
        description: " A clean canvas. ",
      }),
    );
    expect(header).toEqual({
      title: "About Us",
      description: "A clean canvas.",
    });
    expect(headerProps.parse(header)).toEqual(header);
  });

  it("leaves out a line left empty, as one left out is", () => {
    expect(toHeaderProps({ title: "About Us", description: "  " })).toEqual({
      title: "About Us",
    });
    expect(toHeaderProps({ title: "About Us" })).toEqual({
      title: "About Us",
    });
  });
});

describe("toProseProps", () => {
  it("draws what was written as its tree", () => {
    const prose = toProseProps(
      proseBlock.parse({
        body: "<p>We’re <em>very</em> glad you’ve found us.</p>",
      }),
    );
    expect(prose).toEqual({
      tree: {
        type: "root",
        children: [
          {
            type: "element",
            tagName: "p",
            properties: {},
            children: [
              { type: "text", value: "We’re " },
              {
                type: "element",
                tagName: "em",
                properties: {},
                children: [{ type: "text", value: "very" }],
              },
              { type: "text", value: " glad you’ve found us." },
            ],
          },
        ],
      },
    });
    expect(proseProps.parse(prose)).toEqual(prose);
  });

  it("gives every heading an id, and one of its own to each of two that read alike", () => {
    const { tree } = toProseProps({
      body: "<h2>Our Vision</h2><p>To be the Church.</p><h3>Our Vision</h3><h2>Who We Are</h2>",
    });
    expect(tree.children).toMatchObject([
      { tagName: "h2", properties: { id: "our-vision" } },
      { tagName: "p", properties: {} },
      { tagName: "h3", properties: { id: "our-vision-1" } },
      { tagName: "h2", properties: { id: "who-we-are" } },
    ]);
  });

  it("counts the headings of each block apart from another's", () => {
    const body = "<h2>Welcome</h2>";
    expect(toProseProps({ body })).toEqual(toProseProps({ body }));
    expect(toProseProps({ body }).tree.children).toMatchObject([
      { properties: { id: "welcome" } },
    ]);
  });

  it("keeps the site's blocks among its elements, named as the tree names them", () => {
    const { tree } = toProseProps({
      body: '<div data-directive="invite-grid"><div data-directive="invite-card"><h3>New to Chico?</h3></div></div>',
    });
    expect(tree.children).toMatchObject([
      {
        tagName: "div",
        properties: { dataDirective: "invite-grid" },
        children: [
          {
            tagName: "div",
            properties: { dataDirective: "invite-card" },
            children: [{ tagName: "h3", properties: { id: "new-to-chico" } }],
          },
        ],
      },
    ]);
  });

  it("draws nothing written as an empty tree", () => {
    expect(toProseProps({ body: "" })).toEqual({
      tree: { type: "root", children: [] },
    });
  });
});

describe("toEventsProps", () => {
  const WEEK = eventsBlock.parse({
    heading: "Happening this week",
    action: "All events",
    link: "/events",
  });

  it("lists the events of the days from a date on, day by day and the earliest first within a day", () => {
    // From a Sunday: the week's Sunday, Tuesday and Wednesday hold events.
    const week = toEventsProps(WEEK, EVENTS, "2026-10-18");
    expect(week).toEqual({
      heading: "Happening this week",
      items: [
        {
          key: "2026-10-18:/events/sunday-school",
          title: "Sunday School",
          time: "2026-10-18T09:00:00Z",
          link: { to: "/events/sunday-school" },
        },
        {
          key: "2026-10-18:/events/worship-service",
          title: "Worship Service",
          time: "2026-10-18T10:30:00Z",
          link: { to: "/events/worship-service" },
        },
        {
          key: "2026-10-20:/events/harvest-potluck",
          title: "Harvest Potluck",
          time: "2026-10-20T12:30:00Z",
          link: { to: "/events/harvest-potluck" },
        },
        {
          key: "2026-10-21:/events/prayer-meeting",
          title: "Prayer Meeting",
          time: "2026-10-21T18:30:00Z",
          link: { to: "/events/prayer-meeting" },
        },
      ],
      action: { label: "All events", to: "/events" },
    });
    expect(listProps.parse(week)).toEqual(week);
  });

  it("starts on the date it is given, whatever day of the week that is", () => {
    const week = toEventsProps(WEEK, EVENTS, "2026-10-21");
    expect(week.items.map((item) => item.time)).toEqual([
      "2026-10-21T18:30:00Z",
      "2026-10-25T09:00:00Z",
      "2026-10-25T10:30:00Z",
    ]);
  });

  it("lists as many days as the block says, the first among them", () => {
    const times = (days: number) =>
      toEventsProps({ ...WEEK, days }, EVENTS, "2026-10-18").items.map(
        (item) => item.time,
      );
    expect(times(1)).toEqual(["2026-10-18T09:00:00Z", "2026-10-18T10:30:00Z"]);
    expect(times(2)).toEqual(times(1));
    expect(times(3)).toHaveLength(3);
    expect(times(7)).toHaveLength(4);
  });

  it("lists an event once for each day it is held, each under a key of its own", () => {
    const fortnight = toEventsProps(
      { ...WEEK, days: 8 },
      [WORSHIP],
      "2026-10-18",
    );
    expect(fortnight.items.map((item) => item.key)).toEqual([
      "2026-10-18:/events/worship-service",
      "2026-10-25:/events/worship-service",
    ]);
  });

  it("carries on over the end of a month", () => {
    expect(
      toEventsProps(WEEK, [WORSHIP], "2026-10-29").items.map(
        (item) => item.time,
      ),
    ).toEqual(["2026-11-01T10:30:00Z"]);
  });

  it("writes the church's time as it stands, as if it were UTC", () => {
    const [evening] = toEventsProps(
      WEEK,
      [{ ...PRAYER, start: "23:45" }],
      "2026-10-21",
    ).items;
    expect(evening?.time).toBe("2026-10-21T23:45:00Z");
  });

  it("lists an event whose start does not read with no time", () => {
    const [item] = toEventsProps(
      WEEK,
      [{ ...WORSHIP, start: "9:00" }],
      "2026-10-18",
    ).items;
    expect(item).toEqual({
      key: "2026-10-18:/events/worship-service",
      title: "Worship Service",
      link: { to: "/events/worship-service" },
    });
  });

  it("stands with no events, and with neither a heading nor an action", () => {
    expect(toEventsProps(eventsBlock.parse({}), [], "2026-10-18")).toEqual({
      items: [],
    });
    expect(toEventsProps(WEEK, [], "2026-10-18")).toEqual({
      heading: "Happening this week",
      items: [],
      action: { label: "All events", to: "/events" },
    });
  });

  it("takes a heading left empty as none, and an action without both its words and its link as none", () => {
    expect(
      toEventsProps({ ...WEEK, heading: " ", link: "" }, [], "2026-10-18"),
    ).toEqual({ items: [] });
    expect(toEventsProps({ ...WEEK, action: "" }, [], "2026-10-18")).toEqual({
      heading: "Happening this week",
      items: [],
    });
  });
});

describe("toSermonsProps", () => {
  const LATEST = sermonsBlock.parse({
    heading: "Recent sermons",
    action: "See more sermons",
    link: "/sermons",
  });

  it("draws each sermon as a card: the day it was preached, its title, who preached it, and its recording", () => {
    const latest = toSermonsProps(LATEST, [RECORDED]);
    expect(latest).toEqual({
      heading: "Recent sermons",
      items: [
        {
          key: "the-good-shepherd",
          eyebrow: "October 18, 2026",
          title: "The Good Shepherd",
          subtitle: "Jane Doe",
          media: {
            src: "https://i.ytimg.com/vi/dQw4w9WgXcQ/hqdefault.jpg",
            alt: "",
          },
          link: { to: "https://www.youtube.com/watch?v=dQw4w9WgXcQ" },
        },
      ],
      action: { label: "See more sermons", to: "/sermons" },
    });
    expect(cardsProps.parse(latest)).toEqual(latest);
  });

  it("pictures a sermon by its own picture over the frame of its recording", () => {
    const [card] = toSermonsProps(LATEST, [PICTURED]).items;
    expect(card?.media).toEqual({
      src: "https://cdn.example.com/sermons/faith-and-works.jpg",
      alt: "",
    });
    expect(card?.link).toEqual({
      to: "https://www.youtube.com/watch?v=abc123",
    });
  });

  it("draws a sermon that is not recorded with neither a picture nor a link, and one with no speaker named without one", () => {
    const [card] = toSermonsProps(LATEST, [UNRECORDED]).items;
    expect(card).toEqual({
      key: "a-clean-canvas",
      eyebrow: "January 1, 2026",
      title: "A Clean Canvas",
    });
  });

  it("pictures a sermon that is not recorded by its own picture, and still leads nowhere", () => {
    const [card] = toSermonsProps(LATEST, [
      { ...UNRECORDED, image: "https://cdn.example.com/canvas.jpg" },
    ]).items;
    expect(card?.media).toEqual({
      src: "https://cdn.example.com/canvas.jpg",
      alt: "",
    });
    expect(card).not.toHaveProperty("link");
  });

  it("writes the day a sermon was preached in words, the same day wherever it is read", () => {
    const eyebrows = toSermonsProps(LATEST, [
      { ...UNRECORDED, date: "2026-12-31" },
      { ...UNRECORDED, date: "2028-02-29" },
      { ...UNRECORDED, date: "2026-03-08" },
    ]).items.map((card) => card.eyebrow);
    expect(eyebrows).toEqual([
      "December 31, 2026",
      "February 29, 2028",
      "March 8, 2026",
    ]);
  });

  it("keeps the sermons in the order it is given them", () => {
    expect(
      toSermonsProps(LATEST, [RECORDED, PICTURED, UNRECORDED]).items.map(
        (card) => card.key,
      ),
    ).toEqual(["the-good-shepherd", "faith-and-works", "a-clean-canvas"]);
  });

  it("stands with no sermons, and with neither a heading nor an action", () => {
    expect(toSermonsProps(sermonsBlock.parse({}), [])).toEqual({ items: [] });
    expect(toSermonsProps({ ...LATEST, heading: "", action: " " }, [])).toEqual(
      { items: [] },
    );
    expect(toSermonsProps({ ...LATEST, link: "" }, [])).toEqual({
      heading: "Recent sermons",
      items: [],
    });
  });
});
