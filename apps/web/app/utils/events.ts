// When an event is held, and where its page is, are `@bbf/utils`' to say.
export {
  dateOfDay,
  heldOn,
  minutes,
  pathOf,
  slugOf,
  toDate,
} from "@bbf/utils/events";

/** Minutes from midnight as an instant of the first day, which a time formats. */
export const toTime = (time: number) => new Date(time * 60 * 1000);
