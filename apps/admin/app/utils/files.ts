/** How the admin shows a file in place, by what its media type is. */
export type FileShown = "image" | "audio" | "video" | "pdf";

/**
 * How a file is shown on its own page, of its media type: an image as a
 * picture, a recording in the browser's own player, a PDF in a frame. For
 * anything else, nothing: the file is opened, or downloaded, by its link.
 */
export const toFileShown = (mime: string): FileShown | null => {
  if (mime.startsWith("image/")) return "image";
  if (mime.startsWith("audio/")) return "audio";
  if (mime.startsWith("video/")) return "video";
  return mime === "application/pdf" ? "pdf" : null;
};

/** The units a file size climbs through, 1024 at a time. */
const UNITS = ["byte", "kilobyte", "megabyte", "gigabyte", "terabyte"] as const;

/**
 * A size in bytes as a number and the unit it is read in, as the content's
 * browser shows a document's: 1536 is 1.5 of a kilobyte.
 */
export const toFileSize = (
  bytes: number,
): { value: number; unit: (typeof UNITS)[number] } => {
  let value = bytes;
  let unit = 0;
  while (value >= 1024 && unit < UNITS.length - 1) {
    value /= 1024;
    unit += 1;
  }
  return { value, unit: UNITS[unit]! };
};
