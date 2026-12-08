import type { PageEntry, PageStatus } from "@bbf/schema/types";

import type { PageEntryRow } from "../types";

export const toPageEntry = (row: PageEntryRow): PageEntry => ({
  id: row.id,
  parentId: row.parent_id,
  slug: row.slug,
  position: row.position,
  path: row.path,
  title: row.title,
  description: row.description,
  nav: row.nav,
  // The table holds the column to the two by a check.
  status: row.status as PageStatus,
  kind: row.kind,
  count: row.count,
  createdAt: row.created_at.toISOString(),
  updatedAt: row.updated_at.toISOString(),
});
