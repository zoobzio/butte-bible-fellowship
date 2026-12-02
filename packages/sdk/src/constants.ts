/** How long one attempt of each kind of call may take, in milliseconds. */
export const TIMEOUTS = {
  /** A read: a row, a list, a page. */
  read: 10_000,
  /** A write of JSON. */
  write: 15_000,
  /** An upload: an image of 4 MB at most, over whatever line the caller has. */
  upload: 60_000,
  /** The sync of the sermons, which waits on YouTube. */
  sync: 120_000,
} as const;

/** The media type an upload's body is sent as. */
export const FORM = "multipart/form-data";
