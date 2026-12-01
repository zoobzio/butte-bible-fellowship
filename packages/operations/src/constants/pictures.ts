/**
 * The kind of image each extension a picture is kept under names: the kinds
 * the schema's `personAvatar` takes, and no other.
 */
export const PICTURE_TYPES: Record<string, string> = {
  jpg: "image/jpeg",
  png: "image/png",
  webp: "image/webp",
};

/** The hosts Vercel Blob serves a store's files from. */
export const BLOB_HOST = ".blob.vercel-storage.com";

/**
 * The folder the people's photos are kept in, and the events' pictures.
 * The first is still named for the staff, whose photos were the first kept
 * there, so the ones kept stay where they are read.
 */
export const STAFF_FOLDER = "staff";
export const EVENT_FOLDER = "events";

/**
 * The folder the home page's picture is kept in, and what names it there:
 * the page is one row, with no id of its own.
 */
export const HOME_FOLDER = "home";
export const HOME_PICTURE = 1;
