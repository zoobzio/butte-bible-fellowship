// The church's calendar, as a dataset: this file runs as an app is built,
// never in a browser. It asks the API for the events the site shows and
// holds each as a JSCalendar entry, which a calendar block reads.
import type { JSCalendar } from "@zoobzio/time";

import { churchEvents } from "@bbf/schema";
import { toCalendarEvent } from "@bbf/utils/dto/event";
import { defineSeriesDataset } from "@zoobzio/dataset";

import { TIME_ZONE } from "../shared/constants/time";

/** Where the API is, as the app's own client of it is told. */
const HOST =
  process.env.NUXT_PRESS_CLIENTS_API_HOST ?? "http://localhost:3002/api";

/** How long an app waits for the API, which starts beside it, in seconds. */
const PATIENCE = 60;

/**
 * The events the API lists. An app that starts beside the API asks
 * before it listens, so a refusal is asked again, a second later.
 */
const listed = async (tries = PATIENCE): Promise<Response> => {
  try {
    return await fetch(`${HOST}/web/events`);
  } catch (error) {
    if (tries <= 1) throw error;
    await new Promise((resolve) => setTimeout(resolve, 1000));
    return listed(tries - 1);
  }
};

const load = async (): Promise<JSCalendar.Event[]> => {
  const response = await listed();
  if (!response.ok)
    throw new Error(`The API listed no events: ${response.status}`);
  return churchEvents
    .parse(await response.json())
    .map((event) => toCalendarEvent(event, TIME_ZONE));
};

export default defineSeriesDataset<JSCalendar.Event>({
  load,
  key: "uid",
  at: "start",
  label: "title",
  timeZone: TIME_ZONE,
  search: (entry) => [entry.title, entry.description],
});
