/** The admin's lists the database keeps a count of the writes of. */
export type ChangeSurface = "people" | "content" | "sermons";

/**
 * What the admin's lists have been through, as the database counts it: one
 * more with every write to what a list shows, an addition, a change or a
 * removal alike.
 */
export interface ChangesProvider {
  /**
   * The mark a list stands at: what a list read now is handed back with,
   * and what it is asked with later, for whether it still stands. Read it
   * before the list itself: a write that lands between the two is then in
   * the list and not in the mark, and costs the next poll a read it did
   * not need, where the other order would lose the write.
   */
  mark(surface: ChangeSurface): Promise<string>;
}
