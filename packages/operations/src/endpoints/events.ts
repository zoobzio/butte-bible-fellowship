// The endpoints over the events of the church, as the admin keeps them.
import {
  eventArticle,
  eventBody,
  eventId,
  eventImage,
  eventListing,
  eventQuery,
  eventRecord,
  eventRecords,
  eventWindow,
} from "@bbf/schema";
import { apiary } from "open-apiary";
import { z } from "zod";

import { EventsContract } from "../contracts/admin";
import { EventNotFound } from "../exceptions/records";
import { UPLOAD, upload } from "../utils/uploads";

export const getEvents = apiary
  .GET("/events", { query: eventQuery }, eventListing)
  .handle((ctx, input) => ctx.resolve(EventsContract).list(input.query))
  .withScopes("events:read")
  .withTags("events")
  .withSpec({
    summary: "List events",
    description:
      "One page of the events the query finds, searched, filtered and sorted as it asks: the recurring ones and the one-offs together.",
  });

/** The events held within a span of days: what the calendar lays out. */
export const getEventsHeld = apiary
  .GET("/events/held", { query: eventWindow }, eventRecords)
  .handle((ctx, input) => ctx.resolve(EventsContract).held(input.query))
  .withScopes("events:read")
  .withTags("events")
  .withSpec({
    summary: "List the events held within a span of days",
    description:
      "Every event held between `from` and `to`, unpaged, searched and filtered as the list is. A recurring event is listed once, however many days of the span it is held on. This is what a calendar asks for.",
  });

export const postEvents = apiary
  .POST("/events", { body: eventBody }, eventRecord)
  .handle((ctx, input) => ctx.resolve(EventsContract).create(input.body))
  .withScopes("events:write")
  .withTags("events")
  .withSpec({
    summary: "Add an event",
    description:
      "Adds an event from its details, and answers with its record. What is written about it and its picture are written on their own, once it is added.",
  });

export const getEventsById = apiary
  .GET("/events/{id}", { path: eventId }, eventRecord)
  .handle((ctx, input) => ctx.resolve(EventsContract).fetch(input.path.id))
  .withExceptions(EventNotFound)
  .withScopes("events:read")
  .withTags("events")
  .withSpec({
    summary: "Get an event",
    description: "One event, with everything the admin keeps of it.",
  });

export const putEventsById = apiary
  .PUT("/events/{id}", { path: eventId, body: eventBody }, eventRecord)
  .handle((ctx, input) =>
    ctx.resolve(EventsContract).update(input.path.id, input.body),
  )
  .withExceptions(EventNotFound)
  .withScopes("events:write")
  .withTags("events")
  .withSpec({
    summary: "Update an event",
    description:
      "Replaces an event's details with the body. What is written about it and its picture are left as they are.",
  });

/** An event, removed, and the picture it had dropped from the store. */
export const deleteEventsById = apiary
  .DELETE("/events/{id}", { path: eventId }, z.undefined())
  .handle(async (ctx, input) => {
    await ctx.resolve(EventsContract).remove(input.path.id);
    return undefined;
  })
  .withStatus(204)
  .withExceptions(EventNotFound)
  .withScopes("events:write")
  .withTags("events")
  .withSpec({
    summary: "Remove an event",
    description: "Removes an event, and drops its picture from the store.",
  });

/** What is written about an event, on its own. */
export const patchEventsByIdBody = apiary
  .PATCH(
    "/events/{id}/body",
    { path: eventId, body: eventArticle },
    eventRecord,
  )
  .handle((ctx, input) =>
    ctx.resolve(EventsContract).setBody(input.path.id, input.body),
  )
  .withExceptions(EventNotFound)
  .withScopes("events:write")
  .withTags("events")
  .withSpec({
    summary: "Write what is written about an event",
    description:
      "Replaces what is written about an event, and nothing else of it. A body without one clears it.",
  });

/**
 * An event's picture, uploaded: a form with the image as its `file`. The
 * image is kept in the store and the event pointed at it, and the record
 * is the answer.
 */
export const patchEventsByIdImage = apiary
  .PATCH(
    "/events/{id}/image",
    { path: eventId, body: upload(eventImage) },
    eventRecord,
  )
  .handle((ctx, input) =>
    ctx.resolve(EventsContract).setImage(input.path.id, input.body.file),
  )
  .withExceptions(EventNotFound)
  .withScopes("events:write")
  .withTags("events", UPLOAD)
  .withSpec({
    summary: "Upload an event's picture",
    description:
      "Stores a picture and points the event at it, in place of any it had. Send a form (`multipart/form-data`) with the image as its `file`: a JPEG, PNG or WebP of 4 MB at most. The answer is the event's record with the picture's URL.",
  });

/** An event's picture, removed: the record without one is the answer. */
export const deleteEventsByIdImage = apiary
  .DELETE("/events/{id}/image", { path: eventId }, eventRecord)
  .handle((ctx, input) => ctx.resolve(EventsContract).clearImage(input.path.id))
  .withExceptions(EventNotFound)
  .withScopes("events:write")
  .withTags("events")
  .withSpec({
    summary: "Remove an event's picture",
    description:
      "Removes an event's picture from the store. The answer is its record without one.",
  });
