import type { ChurchEvent } from "@bbf/schema/types";

import { describe, expect, it } from "vitest";

import {
  addDays,
  dateOfDay,
  heldOn,
  minutes,
  pathOf,
  slugOf,
  toDate,
} from "../src/events";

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

/** Held on the first and the third Saturday of every month. */
const BREAKFAST: ChurchEvent = {
  slug: "mens-breakfast",
  title: "Men’s Breakfast",
  day: "saturday",
  weeks: [1, 3],
  start: "08:00",
};

/** A Sunday, and held once. */
const POTLUCK: ChurchEvent = {
  slug: "harvest-potluck",
  title: "Harvest Potluck",
  date: "2026-10-18",
  start: "12:30",
};

const EVENTS = [WORSHIP, PRAYER, POTLUCK, BREAKFAST, SUNDAY_SCHOOL];

const slugs = (events: ChurchEvent[]) => events.map((event) => event.slug);

describe("toDate", () => {
  it("is the instant a calendar day starts in UTC", () => {
    expect(toDate("2026-10-18").toISOString()).toBe("2026-10-18T00:00:00.000Z");
    expect(toDate("2026-10-18").getUTCDay()).toBe(0);
  });

  it("is no date for a day the calendar has none of", () => {
    expect(Number.isNaN(toDate("soon").getTime())).toBe(true);
  });
});

describe("addDays", () => {
  it("is the calendar day so many days after another", () => {
    expect(addDays("2026-10-18", 0)).toBe("2026-10-18");
    expect(addDays("2026-10-18", 1)).toBe("2026-10-19");
    expect(addDays("2026-10-18", 7)).toBe("2026-10-25");
  });

  it("is the day so many days before, for a count below zero", () => {
    expect(addDays("2026-10-18", -1)).toBe("2026-10-17");
    expect(addDays("2026-03-01", -1)).toBe("2026-02-28");
  });

  it("carries over the end of a month, of a year, and of a February with a leap day", () => {
    expect(addDays("2026-10-31", 1)).toBe("2026-11-01");
    expect(addDays("2026-12-31", 1)).toBe("2027-01-01");
    expect(addDays("2028-02-28", 1)).toBe("2028-02-29");
    expect(addDays("2026-02-28", 1)).toBe("2026-03-01");
  });

  it("is not shifted by a change of the clocks", () => {
    // The clocks of the church go forward on March 8 and back on November 1.
    expect(addDays("2026-03-07", 1)).toBe("2026-03-08");
    expect(addDays("2026-03-08", 1)).toBe("2026-03-09");
    expect(addDays("2026-10-31", 2)).toBe("2026-11-02");
  });
});

describe("dateOfDay", () => {
  it("is a date that falls on the day of the week, Sunday first", () => {
    expect(dateOfDay("sunday")).toBe("1970-01-04");
    expect(dateOfDay("wednesday")).toBe("1970-01-07");
    expect(dateOfDay("saturday")).toBe("1970-01-10");
    expect(toDate(dateOfDay("thursday")).getUTCDay()).toBe(4);
  });
});

describe("minutes", () => {
  it("is a time of day as minutes from midnight", () => {
    expect(minutes("00:00")).toBe(0);
    expect(minutes("09:05")).toBe(545);
    expect(minutes("18:30")).toBe(1110);
    expect(minutes("23:59")).toBe(1439);
  });

  it("reads an hour of one digit, and a time with space about it", () => {
    expect(minutes("9:30")).toBe(570);
    expect(minutes(" 10:00 ")).toBe(600);
  });

  it("is null for a time left out, and for one that does not read", () => {
    expect(minutes(undefined)).toBeNull();
    expect(minutes("")).toBeNull();
    expect(minutes("noon")).toBeNull();
    expect(minutes("10:00:00")).toBeNull();
    expect(minutes("10.30")).toBeNull();
  });

  it("is null for a time the clock has none of", () => {
    expect(minutes("24:00")).toBeNull();
    expect(minutes("12:60")).toBeNull();
  });
});

describe("slugOf", () => {
  it("is the event's own slug", () => {
    expect(slugOf(WORSHIP)).toBe("worship-service");
    expect(slugOf({ ...WORSHIP, title: "Something Else" })).toBe(
      "worship-service",
    );
  });

  it("is made of its title for an event with none: lower case, a hyphen between its words", () => {
    expect(slugOf({ ...WORSHIP, slug: "" })).toBe("worship-service");
    expect(slugOf({ ...PRAYER, slug: "", title: "  Prayer & Praise!  " })).toBe(
      "prayer-praise",
    );
    expect(
      slugOf({ ...PRAYER, slug: "", title: "Vacation Bible School 2026" }),
    ).toBe("vacation-bible-school-2026");
  });

  it("drops an apostrophe and an accent, and keeps the letter under it", () => {
    expect(slugOf({ ...BREAKFAST, slug: "" })).toBe("mens-breakfast");
    expect(slugOf({ ...BREAKFAST, slug: "", title: "Women's Café" })).toBe(
      "womens-cafe",
    );
  });
});

describe("pathOf", () => {
  it("is the address of the event's own page", () => {
    expect(pathOf(WORSHIP)).toBe("/events/worship-service");
    expect(pathOf({ ...BREAKFAST, slug: "" })).toBe("/events/mens-breakfast");
  });
});

describe("heldOn", () => {
  it("is the events held every week on a day of it, the earliest first", () => {
    expect(slugs(heldOn(EVENTS, "sunday"))).toEqual([
      "sunday-school",
      "worship-service",
    ]);
    expect(slugs(heldOn(EVENTS, "wednesday"))).toEqual(["prayer-meeting"]);
    expect(heldOn(EVENTS, "monday")).toEqual([]);
  });

  it("leaves out a one-off, whatever day its date falls on", () => {
    expect(
      slugs(heldOn([POTLUCK, { ...POTLUCK, day: "sunday" }], "sunday")),
    ).toEqual([]);
  });

  it("lists an event of some weeks of the month with its day's", () => {
    expect(slugs(heldOn(EVENTS, "saturday"))).toEqual(["mens-breakfast"]);
  });
});
