import type {
  ViewBody,
  ViewPath,
  ViewRecord,
  ViewRecords,
  ViewSurface,
} from "@bbf/schema/types";

import { toViewArguments, toViewRecord } from "@bbf/utils";
import { useDatabase } from "#layers/bbf/server/composables/database";

/**
 * The saved views of the admin's lists, each a user's own: every call
 * names whose by the id of the user, and reaches no one else's.
 */
export const useViews = () => {
  const db = useDatabase();

  /** A user's views of one list, in the order they were saved. */
  const list = async (
    user: string,
    surface: ViewSurface,
  ): Promise<ViewRecords> => {
    const rows = await db.views.list({ user, surface });
    return rows.map((row) => toViewRecord(row, surface));
  };

  /**
   * A view saved under the id its address names: a new one written, or
   * the user's own of that list given its new name and payload. An id is
   * a view's own among its user's views of the list, so a save never
   * reaches a view of another user's. The payload is the body's, as its
   * list's schema left it: the database holds it to no shape.
   */
  const save = async (
    user: string,
    path: ViewPath,
    body: ViewBody,
  ): Promise<ViewRecord | null> => {
    const row = await db.views.save.first(toViewArguments(user, path, body));
    return row === null ? null : toViewRecord(row, path.surface);
  };

  /** Removes a user's own view of a list. */
  const remove = async (user: string, path: ViewPath): Promise<boolean> => {
    const deleted = await db.views.delete({
      user,
      surface: path.surface,
      id: path.id,
    });
    return deleted > 0;
  };

  return { list, save, remove };
};
