import { z } from "zod";

/**
 * The tag of an endpoint that takes a picture: an upload, with the image
 * as the `file` of its form. The server that hosts the API knows by it
 * which requests may be as large as a picture, and no larger.
 */
export const UPLOAD = "upload";

/** The form of an upload: its fields, the image as its `file`. */
export const upload = <F extends z.ZodType<File>>(file: F) =>
  z.object({ file });
