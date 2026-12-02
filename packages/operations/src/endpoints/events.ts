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
  .withSpec({ summary: "List events" });

/** The events held within a span of days: what the calendar lays out. */
export const getEventsHeld = apiary
  .GET("/events/held", { query: eventWindow }, eventRecords)
  .handle((ctx, input) => ctx.resolve(EventsContract).held(input.query))
  .withScopes("events:read")
  .withTags("events")
  .withSpec({ summary: "List the events held within a span of days" });

export const postEvents = apiary
  .POST("/events", { body: eventBody }, eventRecord)
  .handle((ctx, input) => ctx.resolve(EventsContract).create(input.body))
  .withScopes("events:write")
  .withTags("events")
  .withSpec({ summary: "Add an event" });

export const getEventsById = apiary
  .GET("/events/{id}", { path: eventId }, eventRecord)
  .handle((ctx, input) => ctx.resolve(EventsContract).fetch(input.path.id))
  .withExceptions(EventNotFound)
  .withScopes("events:read")
  .withTags("events")
  .withSpec({ summary: "Get an event" });

export const putEventsById = apiary
  .PUT("/events/{id}", { path: eventId, body: eventBody }, eventRecord)
  .handle((ctx, input) =>
    ctx.resolve(EventsContract).update(input.path.id, input.body),
  )
  .withExceptions(EventNotFound)
  .withScopes("events:write")
  .withTags("events")
  .withSpec({ summary: "Update an event" });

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
  .withSpec({ summary: "Remove an event" });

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
  .withSpec({ summary: "Write what is written about an event" });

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
  .withSpec({ summary: "Upload an event's picture" });

/** An event's picture, removed: the record without one is the answer. */
export const deleteEventsByIdImage = apiary
  .DELETE("/events/{id}/image", { path: eventId }, eventRecord)
  .handle((ctx, input) => ctx.resolve(EventsContract).clearImage(input.path.id))
  .withExceptions(EventNotFound)
  .withScopes("events:write")
  .withTags("events")
  .withSpec({ summary: "Remove an event's picture" });
