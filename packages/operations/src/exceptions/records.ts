import { apiary } from "open-apiary";
import { z } from "zod";

/** No person has the id. The problem carries the id the call named. */
export class PersonNotFound extends apiary.exception("person_not_found", 404, {
  extensions: z.object({ id: z.int() }),
}) {}

/**
 * No event is there: none has the id the admin named, or none goes by the
 * slug the site did.
 */
export class EventNotFound extends apiary.exception("event_not_found", 404) {}

/**
 * No sermon is there: none has the id the admin named, or none published
 * goes by the slug the site did.
 */
export class SermonNotFound extends apiary.exception("sermon_not_found", 404) {}
