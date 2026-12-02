import {
  EVENT_IMAGE_SIZE,
  HOME_IMAGE_SIZE,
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
 * The tag of an endpoint that takes a picture: an upload, with the image
 * as the `file` of its form. `@bbf/operations` marks each of its uploads so.
 */
export const UPLOAD = "upload";

/**
 * What a form adds around the image it carries, in bytes: the boundaries
 * and the part's headers, with room to spare.
 */
const FORM_SPARE = 64 * 1024;

/** The most a request to an upload may carry: the largest image, in its form. */
const UPLOAD_SIZE =
  Math.max(PERSON_AVATAR_SIZE, EVENT_IMAGE_SIZE, HOME_IMAGE_SIZE) + FORM_SPARE;

/**
 * Stands ahead of the route of an upload. The route of `@open-apiary/h3`
 * reads the whole form into memory before the endpoint sees it, so a
 * request too large to be a picture is refused here, before it is read.
 * Any other request is passed on, with nothing answered.
 */
export const refuseOversize = defineEventHandler((event) => {
  const length = Number(getRequestHeader(event, "content-length"));
  if (length > UPLOAD_SIZE) {
    setResponseStatus(event, 413);
    setResponseHeaders(event, {
      "content-type": "application/problem+json",
    });
    return problemOf(new ContentTooLargeException("Picture is too large"));
  }
});
