import type {
  CardsProps,
  ChurchEvent,
  EventsBlock,
  HeaderBlock,
  HeaderProps,
  HeroBlock,
  HeroProps,
  ListProps,
  ProseBlock,
  ProseProps,
  Sermon,
  SermonsBlock,
} from "@bbf/schema/types";

import { addDays, eventsOn, pathOf } from "../events";
import { fromHtml } from "../vm/hast";
import { toOutlined } from "./document";

/*
 * A block of a page as its renderer draws it: what the admin wrote of the
 * block, and for a block that lists the church's records, the records it
 * lists, turned into the props of the renderer its type is tied to.
 */

/** A word of a block, or none: one left out, and one left empty. */
const said = (text: string | undefined): string | undefined => {
  const trimmed = text?.trim();
  return trimmed === undefined || trimmed === "" ? undefined : trimmed;
};

/**
 * The call to action of a block: what it says and where it leads, and
 * none unless it has both.
 */
const toAction = (label: string | undefined, to: string | undefined) => {
  const [words, target] = [said(label), said(to)];
  return words === undefined || target === undefined
    ? undefined
    : { label: words, to: target };
};

/** A member of an object where it has a value, and no member where not. */
const held = <K extends string, V>(key: K, value: V | undefined) =>
  (value === undefined ? {} : { [key]: value }) as { [P in K]?: V };

/** A hero as it is drawn: its picture says nothing, and is beside words that do. */
export const toHeroProps = (block: HeroBlock): HeroProps => {
  const image = said(block.image);
  return {
    tagline: block.tagline.trim(),
    ...held("taglineHighlight", said(block.highlight)),
    ...held("description", said(block.description)),
    ...held("action", toAction(block.action, block.link)),
    ...held("media", image === undefined ? undefined : { src: image, alt: "" }),
  };
};

/** A header as it is drawn: its title, over what the page says of itself, where it says it. */
export const toHeaderProps = (block: HeaderBlock): HeaderProps => ({
  title: block.title.trim(),
  ...held("description", said(block.description)),
});

/** Rich text as it is drawn: the tree of what was written, every heading with an id. */
export const toProseProps = (block: ProseBlock): ProseProps => ({
  tree: { type: "root", children: toOutlined(fromHtml(block.body)) },
});

/**
 * The time an event starts on a day, as the list draws one: the time on
 * the church's clock, written as if it were UTC, so the list formats it
 * in UTC and shows the church's time wherever the reader is.
 */
const startsAt = (event: ChurchEvent, date: string): string | undefined =>
  /^\d{2}:\d{2}$/.test(event.start) ? `${date}T${event.start}:00Z` : undefined;

/**
 * The events held in the days from a date on, as a list: an entry for
 * each time one is held, day by day and the earliest first, its title
 * leading to the event's own page.
 */
export const toEventsProps = (
  block: EventsBlock,
  events: ChurchEvent[],
  from: string,
): ListProps => ({
  ...held("heading", said(block.heading)),
  items: Array.from({ length: block.days }, (_, days) =>
    addDays(from, days),
  ).flatMap((date) =>
    eventsOn(events, date).map((event) => ({
      key: `${date}:${pathOf(event)}`,
      title: event.title,
      ...held("time", startsAt(event, date)),
      link: { to: pathOf(event) },
    })),
  ),
  ...held("action", toAction(block.action, block.link)),
});

/** The day a sermon was preached, in words. The day is a calendar day, so UTC keeps it. */
const preached = new Intl.DateTimeFormat("en-US", {
  dateStyle: "long",
  timeZone: "UTC",
});

/** The picture of a sermon: its own, or the frame YouTube keeps of its recording. */
const pictureOf = (sermon: Sermon): string | undefined =>
  sermon.image ??
  (sermon.video === undefined
    ? undefined
    : `https://i.ytimg.com/vi/${sermon.video}/hqdefault.jpg`);

/**
 * Sermons as cards: each under its picture, with the day it was preached
 * and who preached it, its title leading to its recording.
 */
export const toSermonsProps = (
  block: SermonsBlock,
  sermons: Sermon[],
): CardsProps => ({
  ...held("heading", said(block.heading)),
  items: sermons.map((sermon) => {
    const picture = pictureOf(sermon);
    return {
      key: sermon.slug,
      eyebrow: preached.format(new Date(`${sermon.date}T00:00:00Z`)),
      title: sermon.title,
      ...held("subtitle", sermon.speaker),
      ...held(
        "media",
        picture === undefined ? undefined : { src: picture, alt: "" },
      ),
      ...held(
        "link",
        sermon.video === undefined
          ? undefined
          : { to: `https://www.youtube.com/watch?v=${sermon.video}` },
      ),
    };
  }),
  ...held("action", toAction(block.action, block.link)),
});
