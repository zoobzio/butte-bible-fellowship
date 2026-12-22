import type { Sermon } from "@bbf/schema/types";

/** Where a sermon's recording is watched, by YouTube's id for it. */
export const watch = (video: string): string =>
  `https://www.youtube.com/watch?v=${encodeURIComponent(video)}`;

/**
 * A sermon's picture: its own where it has one, and otherwise the frame
 * YouTube keeps of its recording, at the size asked for: a row's is the
 * one that is the recording's own shape. One with neither has none.
 */
export const thumbnail = (
  sermon: Pick<Sermon, "image" | "video">,
  size: "mqdefault" | "hqdefault" = "mqdefault",
): string | undefined =>
  sermon.image ??
  (sermon.video === undefined
    ? undefined
    : `https://i.ytimg.com/vi/${encodeURIComponent(sermon.video)}/${size}.jpg`);

/**
 * The day a sermon was preached, as the locale writes a day. It is a
 * calendar day, read in UTC so that no time zone moves it.
 */
export const toPreached = (date: string, locale: string): string =>
  new Intl.DateTimeFormat(locale, {
    dateStyle: "long",
    timeZone: "UTC",
  }).format(new Date(`${date}T00:00:00Z`));
