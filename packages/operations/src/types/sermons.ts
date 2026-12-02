import type {
  SermonBatch,
  SermonBatchQuery,
  SermonDetail,
  SermonSync,
} from "@bbf/schema/types";

import type { FeedVideo } from "./feed";

/** The sermons, as the admin keeps them. */
export interface SermonsProvider {
  /**
   * A batch of the sermons the search finds, the latest preached first,
   * with the cursor of the batch after it, null where there is none, and
   * the mark the sermons stand at as its `since`. Asked with that mark
   * again, and nothing added, changed or removed since, nothing: what the
   * asker holds still stands.
   */
  batch(query: SermonBatchQuery): Promise<SermonBatch | null>;

  /** @throws SermonNotFound when no sermon has the id. */
  fetch(id: number): Promise<SermonDetail>;

  /**
   * The sermons, synced with the church's YouTube channel: one added for
   * each recording its feed lists that the sermons do not hold. One held
   * already is left as it is, so a sync is safe to run again.
   *
   * @throws BadGatewayException when the feed cannot be read.
   */
  sync(): Promise<SermonSync>;
}

/** The church's YouTube channel, as its public feed lists it. */
export interface YoutubeProvider {
  /**
   * The channel's latest recordings, the fifteen newest at most, the
   * newest first.
   *
   * @throws BadGatewayException when the feed cannot be reached, or answers
   * with anything but itself.
   */
  videos(): Promise<FeedVideo[]>;
}
