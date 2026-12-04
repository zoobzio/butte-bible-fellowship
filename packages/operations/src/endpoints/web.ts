// The endpoints the site reads, each under `/web`: what is published of
// the church's records, with no caller asked for. They run as the `web`
// role of the database, apart from the admin's over the same records.
import {
  appearance,
  churchEvent,
  churchEvents,
  connectDocument,
  contentPath,
  eventPath,
  eventsQuery,
  homeDocument,
  pageDocument,
  sermon,
  sermonPath,
  sermons,
  sermonsQuery,
  staffMembers,
} from "@bbf/schema";
import { NotFoundException, apiary } from "open-apiary";

import { SiteContract } from "../contracts/web";
import { ContentNotFound } from "../exceptions/content";
import { EventNotFound, SermonNotFound } from "../exceptions/records";

/** How the site looks over what its theme says, as the site reads it. */
export const getWebAppearance = apiary
  .GET("/web/appearance", {}, appearance)
  .handle((ctx) => ctx.resolve(SiteContract).appearance())
  .withTags("web")
  .withSpec({
    summary: "Get how the site looks",
    description:
      "What the site applies over its theme for a visitor who has not chosen their own look: the overrides of the theme's tokens, and the modifiers to start with. It asks for no caller.",
  });

export const getWebEvents = apiary
  .GET("/web/events", { query: eventsQuery }, churchEvents)
  .handle((ctx, input) => ctx.resolve(SiteContract).events(input.query.from))
  .withTags("web")
  .withSpec({
    summary: "List the events the site shows",
    description:
      "The events the site lists: the recurring ones, Sunday first, then the one-offs held on or after `from`. It asks for no caller.",
  });

export const getWebEventsBySlug = apiary
  .GET("/web/events/{slug}", { path: eventPath }, churchEvent)
  .handle((ctx, input) => ctx.resolve(SiteContract).event(input.path.slug))
  .withExceptions(EventNotFound)
  .withTags("web")
  .withSpec({
    summary: "Get an event by its slug",
    description:
      "One event as the site shows it on its own page, what is written about it included. It asks for no caller.",
  });

export const getWebSermons = apiary
  .GET("/web/sermons", { query: sermonsQuery }, sermons)
  .handle((ctx, input) => ctx.resolve(SiteContract).sermons(input.query.limit))
  .withTags("web")
  .withSpec({
    summary: "List the latest sermons published",
    description:
      "The latest sermons published, newest first, up to `limit`. A draft or an archived sermon is never listed. It asks for no caller.",
  });

export const getWebSermonsBySlug = apiary
  .GET("/web/sermons/{slug}", { path: sermonPath }, sermon)
  .handle((ctx, input) => ctx.resolve(SiteContract).sermon(input.path.slug))
  .withExceptions(SermonNotFound)
  .withTags("web")
  .withSpec({
    summary: "Get a published sermon by its slug",
    description:
      "One published sermon as the site shows it on its own page, what is written about it included. A sermon that is not published is a 404. It asks for no caller.",
  });

export const getWebStaff = apiary
  .GET("/web/staff", {}, staffMembers)
  .handle((ctx) => ctx.resolve(SiteContract).staff())
  .withTags("web")
  .withSpec({
    summary: "List those who serve the church",
    description:
      "The people who serve the church, as the site lists them: the pastor, then the elders, then the staff, each by last name. Members are never listed. It asks for no caller.",
  });

/** The home page, as the site renders it. */
export const getWebSiteHome = apiary
  .GET("/web/site/home", {}, homeDocument)
  .handle((ctx) => ctx.resolve(SiteContract).home())
  .withExceptions(NotFoundException)
  .withTags("web")
  .withSpec({
    summary: "Get the home page as the site renders it",
    description:
      "The home page as a document: the tree of what is written under its hero, every heading with an id, and the hero with the page's title and description as its front matter. It asks for no caller.",
  });

/** About Us, as the site renders it. */
export const getWebSiteAbout = apiary
  .GET("/web/site/about", {}, pageDocument)
  .handle((ctx) => ctx.resolve(SiteContract).about())
  .withExceptions(NotFoundException)
  .withTags("web")
  .withSpec({
    summary: "Get About Us as the site renders it",
    description:
      "About Us as a document: the tree of what is written on it, every heading with an id, and the title and description it opens with as its front matter. It asks for no caller.",
  });

/** The connect page, as the site renders it. */
export const getWebSiteConnect = apiary
  .GET("/web/site/connect", {}, connectDocument)
  .handle((ctx) => ctx.resolve(SiteContract).connect())
  .withExceptions(NotFoundException)
  .withTags("web")
  .withSpec({
    summary: "Get the connect page as the site renders it",
    description:
      "The connect page as a document: the tree of what is written on it, every heading with an id, and how to find and reach the church with the page's title and description as its front matter. It asks for no caller.",
  });

/**
 * A page written in the admin, by its slug: the site addresses a page by
 * its slug alone, wherever the admin has it filed.
 */
export const getWebContentBySlug = apiary
  .GET("/web/content/{slug}", { path: contentPath }, pageDocument)
  .handle((ctx, input) => ctx.resolve(SiteContract).page(input.path.slug))
  .withExceptions(ContentNotFound)
  .withTags("web")
  .withSpec({
    summary: "Get a page by its slug, as the site renders it",
    description:
      "A page written in the admin as a document: the tree of what is written on it, every heading with an id, and its title and description as its front matter. The slug alone names it, whatever folder the admin has it filed in. It asks for no caller.",
  });
