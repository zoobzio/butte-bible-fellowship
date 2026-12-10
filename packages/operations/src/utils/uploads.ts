import { z } from "zod";

/**
 * The tag of an endpoint that takes a file, a picture or a file of the
 * content: an upload, with the file as the `file` of its form. The server
 * that hosts the API knows by it which requests may be as large as the
 * largest of them, and no larger.
 */
export const UPLOAD = "upload";

/** The form of an upload: its fields, the file as its `file`. */
export const upload = <F extends z.ZodType<File>>(file: F) =>
  z.object({ file });
