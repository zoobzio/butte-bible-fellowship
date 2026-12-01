import type { ViewRecord, ViewSurface } from "@bbf/schema/types";

import type { ViewRecordRow } from "../types";

/**
 * A saved view as the admin reads it: its payload as it was stored, and
 * the list it is of, which its row was read by and does not repeat.
 */
export const toViewRecord = (
  row: ViewRecordRow,
  surface: ViewSurface,
): ViewRecord => ({
  id: row.id,
  surface,
  name: row.name,
  payload: row.payload,
  createdAt: row.created_at.toISOString(),
  updatedAt: row.updated_at.toISOString(),
});
