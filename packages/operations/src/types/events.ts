import type {
  EventArticle,
  EventBody,
  EventListing,
  EventQuery,
  EventRecord,
  EventRecords,
  EventWindow,
} from "@bbf/schema/types";

/**
 * The events of the church, as the admin keeps them. An event comes back
 * as the API answers with it, and one that is not there is an
 * `EventNotFound`.
 */
export interface EventsProvider {
  /** One page of the search, and how many events the whole search holds. */
  list(query: EventQuery): Promise<EventListing>;

  /**
   * Every event held within a span of days, searched as the list is, in
   * the admin's own order: a one-off whose date is among the days, and a
   * recurring event that has begun by the last of them, once, whichever of
   * the days it is held on.
   */
  held(query: EventWindow): Promise<EventRecords>;

  /** @throws EventNotFound when no event has the id. */
  fetch(id: number): Promise<EventRecord>;

  create(body: EventBody): Promise<EventRecord>;

  /** @throws EventNotFound when no event has the id. */
  update(id: number, body: EventBody): Promise<EventRecord>;

  /**
   * What is written about an event, on its own: the tree, or none when the
   * body leaves it out. Its details and its picture stay as they are.
   *
   * @throws EventNotFound when no event has the id.
   */
  setBody(id: number, article: EventArticle): Promise<EventRecord>;

  /**
   * An event's picture, kept in the store and the event pointed at it. The
   * picture it had is dropped once nothing shows it.
   *
   * @throws EventNotFound when no event has the id.
   */
  setImage(id: number, file: File): Promise<EventRecord>;

  /** @throws EventNotFound when no event has the id. */
  clearImage(id: number): Promise<EventRecord>;

  /**
   * Removes an event, and drops the picture it had from the store.
   *
   * @throws EventNotFound when no event has the id.
   */
  remove(id: number): Promise<void>;
}
