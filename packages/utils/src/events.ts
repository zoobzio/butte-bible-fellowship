import type { ChurchEvent, EventDay } from "@bbf/schema/types";

import { EVENT_DAYS } from "@bbf/schema";

/*
 * When the church's events are held: an event is on one date, or on a day
 * of every week, or of some weeks of every month. Dates are calendar
 * days, and their arithmetic is done in UTC so that a change of the
 * clocks never shifts one.
 */

const DAY = 24 * 60 * 60 * 1000;

/** A calendar day, as the instant it starts in UTC. */
export const toDate = (date: string) => new Date(`${date}T00:00:00Z`);

const toISO = (date: Date) => date.toISOString().slice(0, 10);

/** The calendar day so many days after another, or before it. */
export const addDays = (date: string, days: number) =>
  toISO(new Date(toDate(date).getTime() + days * DAY));

/** The first Sunday of 1970 moved on to a day of the week: a date that falls on it. */
export const dateOfDay = (day: EventDay) =>
  addDays("1970-01-04", EVENT_DAYS.indexOf(day));

/** A time of day as minutes from midnight, or null for none that reads. */
export const minutes = (time: string | undefined): number | null => {
  const match = /^(\d{1,2}):(\d{2})$/.exec(time?.trim() ?? "");
  if (!match) return null;
  const [hours, mins] = [Number(match[1]), Number(match[2])];
  return hours < 24 && mins < 60 ? hours * 60 + mins : null;
};

/** The slug an event goes by: its own, or one made of its title. */
export const slugOf = (event: ChurchEvent): string => {
  if (event.slug) return event.slug;
  return event.title
    .normalize("NFKD")
    .replace(/[̀-ͯ’']/g, "")
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, "-")
    .replace(/^-|-$/g, "");
};

/** The address of an event's own page on the site. */
export const pathOf = (event: ChurchEvent) => `/events/${slugOf(event)}`;

/** Whether an event is held on a calendar day. */
export const occursOn = (event: ChurchEvent, date: string): boolean => {
  if (event.date) return event.date.slice(0, 10) === date;
  const day = toDate(date);
  if (!event.day || event.day !== EVENT_DAYS[day.getUTCDay()]) return false;
  if (!event.weeks?.length) return true;
  return event.weeks.includes(Math.ceil(day.getUTCDate() / 7));
};

const byStart = (events: ChurchEvent[]) => {
  const start = (event: ChurchEvent) => minutes(event.start) ?? -1;
  return events.toSorted((a, b) => start(a) - start(b));
};

/** The events held on a calendar day, the earliest first. */
export const eventsOn = (events: ChurchEvent[], date: string) =>
  byStart(events.filter((event) => occursOn(event, date)));

/** The events held every week on a day of it, the earliest first. */
export const heldOn = (events: ChurchEvent[], day: EventDay) =>
  byStart(events.filter((event) => !event.date && event.day === day));
