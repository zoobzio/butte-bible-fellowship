import type { ChurchEvent, EventDay, EventRecord } from "@bbf/schema/types";
import type { JSCalendar } from "@zoobzio/time";

import { EVENT_DAYS, hast } from "@bbf/schema";
import { expand, stamp } from "@zoobzio/time";

import type { EventRecordRow, EventRow } from "../types";

// Postgres returns `HH:MM:SS`. The API uses `HH:MM`.
const toEventTime = (time: string): string => time.slice(0, 5);

const toWeeks = (weeks: EventRow["weeks"]): number[] | undefined =>
  weeks?.filter((week): week is number => week !== null);

/**
 * The day of the week a date falls on, as an event names it. The date is
 * a calendar day, YYYY-MM-DD, read as itself and in no time zone.
 */
export const toEventDay = (date: string): EventDay =>
  EVENT_DAYS[new Date(`${date}T00:00:00Z`).getUTCDay()]!;

/**
 * An event as the site reads it. A recurring one is known by the day of
 * the week its date falls on, and carries no date; one held once is known
 * by its date.
 */
export const toChurchEvent = (row: EventRow): ChurchEvent => ({
  slug: row.slug,
  title: row.title,
  summary: row.summary ?? undefined,
  body: row.body == null ? undefined : hast.parse(row.body),
  image: row.image ?? undefined,
  date: row.recurring ? undefined : row.date,
  day: row.recurring ? toEventDay(row.date) : undefined,
  weeks: toWeeks(row.weeks),
  start: toEventTime(row.start_time),
  end: row.end_time === null ? undefined : toEventTime(row.end_time),
});

export const toEventRecord = (row: EventRecordRow): EventRecord => ({
  id: row.id,
  slug: row.slug,
  title: row.title,
  summary: row.summary ?? undefined,
  body: row.body === null ? undefined : hast.parse(row.body),
  image: row.image ?? undefined,
  date: row.date,
  day: toEventDay(row.date),
  recurring: row.recurring,
  weeks: toWeeks(row.weeks),
  start: toEventTime(row.start_time),
  end: row.end_time === null ? undefined : toEventTime(row.end_time),
  createdAt: row.created_at.toISOString(),
  updatedAt: row.updated_at.toISOString(),
});

/** A day of the week as a calendar's rule names it. */
const WEEKDAYS = {
  sunday: "su",
  monday: "mo",
  tuesday: "tu",
  wednesday: "we",
  thursday: "th",
  friday: "fr",
  saturday: "sa",
} as const satisfies Record<EventDay, string>;

/** A time of day, HH:MM, as minutes from midnight. */
const minutesOf = (time: string): number =>
  Number(time.slice(0, 2)) * 60 + Number(time.slice(3, 5));

/**
 * How long an event runs, as a calendar reads it: from its start to its
 * end, which the schema holds to after it.
 */
export const toDuration = (start: string, end: string): string => {
  const span = minutesOf(end) - minutesOf(start);
  return `PT${Math.floor(span / 60)}H${span % 60}M`;
};

/**
 * How a recurring event repeats, as a calendar's rule: on its day of
 * every week, or of the weeks of the month it picks, the first Tuesday
 * and the third, each the nth of its day in the month.
 */
export const toRecurrence = (
  day: EventDay,
  weeks?: number[],
): JSCalendar.RecurrenceRule =>
  weeks === undefined || weeks.length === 0
    ? { frequency: "weekly", byDay: [{ day: WEEKDAYS[day] }] }
    : {
        frequency: "monthly",
        byDay: weeks.map((week) => ({
          day: WEEKDAYS[day],
          nthOfPeriod: week,
        })),
      };

/** The day the site's recurring events are held from: none is held before it. */
const SINCE = "2026-01-01";

/**
 * An event of the site as a calendar holds one: a JSCalendar entry, known
 * by its slug, held from its start in the time zone given, the church's
 * own. One held once is held on its date. A recurring one carries its
 * rule, and starts the first time the rule holds it, which the rule
 * itself is asked for: an entry is held at its start whatever its rule
 * says, so the start is one of the rule's own.
 */
export const toCalendarEvent = (
  event: ChurchEvent,
  timeZone: string,
  now: Date = new Date(),
): JSCalendar.Event => {
  const entry = (date: string): JSCalendar.Event => ({
    "@type": "Event",
    uid: event.slug,
    updated: stamp(now),
    title: event.title,
    ...(event.summary !== undefined && { description: event.summary }),
    start: `${date}T${event.start}:00`,
    timeZone,
    ...(event.end !== undefined && {
      duration: toDuration(event.start, event.end),
    }),
  });
  if (event.date !== undefined || event.day === undefined)
    return entry(event.date ?? SINCE);
  const ruled = {
    ...entry(SINCE),
    recurrenceRule: toRecurrence(event.day, event.weeks),
  };
  // The two months after the day before: every rule holds once in them.
  const [, first] = expand(
    [{ ...ruled, start: `2025-12-31T${event.start}:00` }],
    { start: "2025-12-31T00:00:00Z", end: "2026-03-01T00:00:00Z" },
    timeZone,
  );
  return { ...ruled, start: first?.occurrence.recurrenceId ?? ruled.start };
};
