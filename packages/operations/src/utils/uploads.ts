import { z } from "zod";

/**
 * The tag of an endpoint whose body is a form and not JSON: an upload,
 * with the image as the form's `file`. The server that hosts the API reads
 * the form of a request to one, and hands its fields over as the body.
 */
export const UPLOAD = "upload";

/** The body of an upload: the form's fields, the image as its `file`. */
export const upload = <F extends z.ZodType<File>>(file: F) =>
  z.object({ file });
