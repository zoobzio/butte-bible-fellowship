// The church's calendar, as a dataset: this file runs as an app is built,
// never in a browser. It asks the API for the events the site shows and
// holds each as a JSCalendar entry, which a calendar block reads, with
// the address of the event's own page, which the calendar links it to.
import type { JSCalendar } from "@zoobzio/time";

import { churchEvents } from "@bbf/schema";
import { toCalendarEvent } from "@bbf/utils/dto/event";
import { pathOf } from "@bbf/utils/events";
import { defineSeriesDataset } from "@zoobzio/dataset";

import { TIME_ZONE } from "../shared/constants/time";
import { listed } from "../shared/utils/api";

/** An event with the address of its own page on the site. */
type Held = JSCalendar.Event & { url: string };

export default defineSeriesDataset<Held>({
  load: async () =>
    churchEvents.parse(await listed("/web/events")).map((event) => ({
      ...toCalendarEvent(event, TIME_ZONE),
      url: pathOf(event),
    })),
  key: "uid",
  at: "start",
  label: "title",
  link: "url",
  timeZone: TIME_ZONE,
  search: (entry) => [entry.title, entry.description],
});
