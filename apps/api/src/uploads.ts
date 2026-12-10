import {
  CONTENT_FILE_SIZE,
  EVENT_IMAGE_SIZE,
  PERSON_AVATAR_SIZE,
} from "@bbf/schema";
import {
  defineEventHandler,
  getRequestHeader,
  setResponseHeaders,
  setResponseStatus,
} from "h3";
import { ContentTooLargeException, problemOf } from "open-apiary";

/**
 * The tag of an endpoint that takes a file, a picture or a file of the
 * content: an upload, with the file as the `file` of its form.
 * `@bbf/operations` marks each of its uploads so.
 */
export const UPLOAD = "upload";

/**
 * What a form adds around the file it carries, in bytes: the boundaries
 * and the part's headers, with room to spare.
 */
const FORM_SPARE = 64 * 1024;

/** The most a request to an upload may carry: the largest file, in its form. */
const UPLOAD_SIZE =
  Math.max(PERSON_AVATAR_SIZE, EVENT_IMAGE_SIZE, CONTENT_FILE_SIZE) +
  FORM_SPARE;

/**
 * Stands ahead of the route of an upload. The route of `@open-apiary/h3`
 * reads the whole form into memory before the endpoint sees it, so a
 * request too large to be an upload is refused here, before it is read.
 * Any other request is passed on, with nothing answered.
 */
export const refuseOversize = defineEventHandler((event) => {
  const length = Number(getRequestHeader(event, "content-length"));
  if (length > UPLOAD_SIZE) {
    setResponseStatus(event, 413);
    setResponseHeaders(event, {
      "content-type": "application/problem+json",
    });
    return problemOf(new ContentTooLargeException("File is too large"));
  }
});
