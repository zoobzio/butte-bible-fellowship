import { describe, expect, it } from "vitest";

import type { ChurchEvent } from "@bbf/schema/types";

import { dateOfDay, minutes, pathOf, slugOf, toTime } from "~/utils/events";

describe("dateOfDay", () => {
  it("is a date that falls on the day of the week", () => {
    const days = ["sunday", "wednesday", "saturday"] as const;
    expect(
      days.map((day) => new Date(`${dateOfDay(day)}T00:00:00Z`).getUTCDay()),
    ).toEqual([0, 3, 6]);
  });
});

describe("minutes", () => {
  it("reads a time of day on a 24-hour clock", () => {
    expect(minutes("00:00")).toBe(0);
    expect(minutes("08:45")).toBe(525);
    expect(minutes("7:00")).toBe(420);
    expect(minutes("13:00")).toBe(780);
  });

  it("is null for what is not a time", () => {
    for (const time of [undefined, "", "noon", "8:45am", "24:00", "10:60"]) {
      expect(minutes(time), String(time)).toBeNull();
    }
  });
});

describe("toTime", () => {
  it("is a time of day as a moment, read in UTC", () => {
    expect(toTime(525).toISOString()).toBe("1970-01-01T08:45:00.000Z");
  });
});

describe("slugOf", () => {
  const event = (title: string, slug?: string): ChurchEvent => ({
    title,
    slug,
    start: "10:00",
  });

  it("is the event's own slug when it has one", () => {
    expect(slugOf(event("Servicio de Adoración", "worship-service"))).toBe(
      "worship-service",
    );
  });

  it("is made from the title otherwise: lowercase, plain, hyphenated", () => {
    expect(slugOf(event("Worship Service"))).toBe("worship-service");
    expect(slugOf(event("Men’s Breakfast & Bible Study"))).toBe(
      "mens-breakfast-bible-study",
    );
    expect(slugOf(event("Servicio de Adoración"))).toBe(
      "servicio-de-adoracion",
    );
    expect(slugOf(event("  Stamp Ministry (1st & 3rd)  "))).toBe(
      "stamp-ministry-1st-3rd",
    );
  });

  it("puts the event's page under the events page", () => {
    expect(pathOf(event("Worship Service"))).toBe("/events/worship-service");
  });
});
