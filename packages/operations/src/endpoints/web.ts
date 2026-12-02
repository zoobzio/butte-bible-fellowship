// The endpoints the site reads, each under `/web`: what is published of
// the church's records, with no caller asked for. They run as the `web`
// role of the database, apart from the admin's over the same records.
import {
  appearance,
  churchEvent,
  churchEvents,
  eventPath,
  eventsQuery,
  sermon,
  sermonPath,
  sermons,
  sermonsQuery,
  staffMembers,
} from "@bbf/schema";
import { apiary } from "open-apiary";

import { SiteContract } from "../contracts/web";
import { EventNotFound, SermonNotFound } from "../exceptions/records";

/** How the site looks over what its theme says, as the site reads it. */
export const getWebAppearance = apiary
  .GET("/web/appearance", {}, appearance)
  .handle((ctx) => ctx.resolve(SiteContract).appearance())
  .withTags("web")
  .withSpec({ summary: "Get how the site looks" });

export const getWebEvents = apiary
  .GET("/web/events", { query: eventsQuery }, churchEvents)
  .handle((ctx, input) => ctx.resolve(SiteContract).events(input.query.from))
  .withTags("web")
  .withSpec({ summary: "List the events the site shows" });

export const getWebEventsBySlug = apiary
  .GET("/web/events/{slug}", { path: eventPath }, churchEvent)
  .handle((ctx, input) => ctx.resolve(SiteContract).event(input.path.slug))
  .withExceptions(EventNotFound)
  .withTags("web")
  .withSpec({ summary: "Get an event by its slug" });

export const getWebSermons = apiary
  .GET("/web/sermons", { query: sermonsQuery }, sermons)
  .handle((ctx, input) => ctx.resolve(SiteContract).sermons(input.query.limit))
  .withTags("web")
  .withSpec({ summary: "List the latest sermons published" });

export const getWebSermonsBySlug = apiary
  .GET("/web/sermons/{slug}", { path: sermonPath }, sermon)
  .handle((ctx, input) => ctx.resolve(SiteContract).sermon(input.path.slug))
  .withExceptions(SermonNotFound)
  .withTags("web")
  .withSpec({ summary: "Get a published sermon by its slug" });

export const getWebStaff = apiary
  .GET("/web/staff", {}, staffMembers)
  .handle((ctx) => ctx.resolve(SiteContract).staff())
  .withTags("web")
  .withSpec({ summary: "List those who serve the church" });
