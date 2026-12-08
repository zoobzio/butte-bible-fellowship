import { withDedupe, withRetry, withTimeout } from "openapi-press";
import { TIMEOUTS } from "./constants";

/**
 * A `GET`: shared among identical calls in flight, and retried twice on a
 * transient failure, after 200 ms and then 400 ms.
 */
export const read = [withDedupe(), withRetry(), withTimeout(TIMEOUTS.read)];

/**
 * The search of a list, a `POST …/search`: a read with a body. It writes
 * nothing, so it is treated as a `GET` is, and sent again where a `POST`
 * that writes would not be.
 */
export const search = [
  withDedupe(),
  withRetry({ methods: ["POST"] }),
  withTimeout(TIMEOUTS.read),
];

/**
 * A write: sent once. A request that failed may still have been applied,
 * and the SDK does not guess: the caller decides whether to send it again.
 */
export const write = [withTimeout(TIMEOUTS.write)];

/** A write of a form with a file in it: given longer. */
export const upload = [withTimeout(TIMEOUTS.upload)];

/** The sync of the sermons, which waits on YouTube: given longest. */
export const sync = [withTimeout(TIMEOUTS.sync)];
