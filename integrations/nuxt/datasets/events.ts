// The church's calendar, as a dataset: this file runs as an app is built,
// never in a browser. It asks the API for the events the site shows and
// holds each as a JSCalendar entry, which a calendar block reads.
import type { JSCalendar } from "@zoobzio/time";

import { churchEvents } from "@bbf/schema";
import { toCalendarEvent } from "@bbf/utils/dto/event";
import { defineSeriesDataset } from "@zoobzio/dataset";

import { TIME_ZONE } from "../shared/constants/time";
import { listed } from "../shared/utils/api";

export default defineSeriesDataset<JSCalendar.Event>({
  load: async () =>
    churchEvents
      .parse(await listed("/web/events"))
      .map((event) => toCalendarEvent(event, TIME_ZONE)),
  key: "uid",
  at: "start",
  label: "title",
  timeZone: TIME_ZONE,
  search: (entry) => [entry.title, entry.description],
});
