import type { EventHandler, H3Event } from "h3";
import type { Apiary, Bundle, Caller, IdOf } from "open-apiary";

import {
  EVENT_IMAGE_SIZE,
  HOME_IMAGE_SIZE,
  PERSON_AVATAR_SIZE,
} from "@bbf/schema";
import {
  defineEventHandler,
  getQuery,
  getRequestHeader,
  getRequestHeaders,
  getRouterParams,
  readFormData,
  setResponseHeaders,
  setResponseStatus,
} from "h3";
import { ContentTooLargeException, problemOf } from "open-apiary";

/**
 * The tag of an endpoint whose body is a form: an upload, with the image
 * as the form's `file`. `@bbf/operations` marks each of its uploads so.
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
 * Makes the event handler of an upload. It is the handler `@open-apiary/h3`
 * makes of an endpoint, but for the body: h3 reads a JSON body, and an
 * upload carries a form, so the fields of the form are handed to the
 * engine as the body, the image among them as a `File`. A form that
 * cannot be read is no body, which the validator of the endpoint answers.
 * A request too large to be a picture is refused before it is read.
 *
 * @param apiary - The engine.
 * @param id - The operation id of the endpoint.
 * @param caller - Builds the caller of a request.
 */
export const defineUploadRoute = <B extends Bundle>(
  apiary: Apiary<B>,
  id: IdOf<B>,
  caller: (event: H3Event) => Promise<Caller | undefined>,
): EventHandler =>
  defineEventHandler(async (event) => {
    const length = Number(getRequestHeader(event, "content-length"));
    if (length > UPLOAD_SIZE) {
      setResponseStatus(event, 413);
      setResponseHeaders(event, {
        "content-type": "application/problem+json",
      });
      return problemOf(new ContentTooLargeException("Picture is too large"));
    }
    const form = await readFormData(event).catch(() => null);
    const { status, body, headers } = await apiary.respond(
      id,
      {
        path: getRouterParams(event, { decode: true }),
        query: getQuery(event),
        headers: getRequestHeaders(event),
        body: form === null ? undefined : Object.fromEntries(form),
      },
      await caller(event),
    );
    setResponseStatus(event, status);
    if (headers !== undefined) {
      setResponseHeaders(event, headers);
    }
    return body ?? null;
  });
