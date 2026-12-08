import type { CalendarDay } from "~/types/events";

import type { ChurchEvent } from "@bbf/schema/types";

import { addDays, eventsOn, toDate } from "@bbf/utils/events";
import { TIME_ZONE } from "#layers/bbf/shared/constants/time";

// Dates are calendar days. Do date arithmetic in UTC to prevent DST shifts.
// When an event is held, and where its page is, are the API's to say too,
// as it lists a page's events: both read them from `@bbf/utils`.
export {
  addDays,
  dateOfDay,
  eventsOn,
  heldOn,
  minutes,
  occursOn,
  pathOf,
  slugOf,
  toDate,
} from "@bbf/utils/events";

const toISO = (date: Date) => date.toISOString().slice(0, 10);

export const churchDate = (now: Date): string => {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: TIME_ZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(now);
  const part = (type: string) => parts.find((p) => p.type === type)!.value;
  return `${part("year")}-${part("month")}-${part("day")}`;
};

export const addMonths = (date: string, months: number) => {
  const first = toDate(`${date.slice(0, 7)}-01`);
  first.setUTCMonth(first.getUTCMonth() + months);
  return toISO(first);
};

const startOfWeek = (date: string) => addDays(date, -toDate(date).getUTCDay());

export const monthOf = (date: string): string[] => {
  const end = addDays(startOfWeek(addDays(addMonths(date, 1), -1)), 6);
  const dates: string[] = [];
  for (
    let day = startOfWeek(addMonths(date, 0));
    day <= end;
    day = addDays(day, 1)
  ) {
    dates.push(day);
  }
  return dates;
};

export const toTime = (time: number) => new Date(time * 60 * 1000);

export const calendar = (events: ChurchEvent[], date: string): CalendarDay[] =>
  monthOf(date).map((day) => ({ date: day, events: eventsOn(events, day) }));
