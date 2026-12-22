import type { EventRecord, EventWindow } from "@bbf/schema/types";

import type { CalendarEntry, CalendarFetchParams } from "~/types/calendar";

import { toDuration, toRecurrence } from "@bbf/utils/dto/event";

import { toFilterQuery } from "~/utils/listing";

/**
 * An event as the calendar lays it out: held on its date from its start,
 * in the time zone given, the church's own, and on from there by its rule
 * when it recurs. It is known to the calendar by its row's number, which
 * is what leads back to its page.
 */
export const toEntry = (
  record: EventRecord,
  timeZone: string,
): CalendarEntry => ({
  "@type": "Event",
  uid: String(record.id),
  updated: record.updatedAt,
  title: record.title,
  ...(record.summary !== undefined && { description: record.summary }),
  start: `${record.date}T${record.start}:00`,
  timeZone,
  ...(record.end !== undefined && {
    duration: toDuration(record.start, record.end),
  }),
  ...(record.recurring && {
    recurrenceRule: toRecurrence(record.day, record.weeks),
  }),
});

/**
 * What a calendar asks the API for: the first and the last of the days it
 * shows, the free text as `q`, and one filter per key, as a table's are
 * named.
 */
export const toWindowQuery = (
  days: string[],
  { query, filters }: Pick<CalendarFetchParams, "query" | "filters">,
): Record<string, string> & Pick<EventWindow, "from" | "to"> => ({
  ...toFilterQuery(filters),
  from: days[0]!,
  to: days.at(-1)!,
  ...(query === "" ? {} : { q: query }),
});
