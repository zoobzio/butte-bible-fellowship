import type { ContentRecord, StoredFile } from "@bbf/schema/types";

import { hast } from "@bbf/schema";

import type { ContentRecordRow, ContentRow, StoredFileRow } from "../types";
import type { ContentDocument } from "./document";

import { toDocument } from "./document";

export const toContentRecord = (row: ContentRecordRow): ContentRecord => ({
  id: row.id,
  folder: row.folder_id ?? undefined,
  mime: row.mime,
  slug: row.slug,
  title: row.title,
  description: row.description ?? undefined,
  body: row.body === null ? undefined : hast.parse(row.body),
  size: row.size,
  url: row.url ?? undefined,
  createdAt: row.created_at.toISOString(),
  updatedAt: row.updated_at.toISOString(),
});

/**
 * A page as the site reads it: its title and description as its front
 * matter, over what is written on it, every heading with an id.
 */
export const toContentDocument = (row: ContentRow): ContentDocument =>
  toDocument(
    { title: row.title, description: row.description ?? undefined },
    row.body,
  );

/**
 * A file as whoever serves it at its path reads it: its kind, its size
 * and where its store keeps it. A file's row holds where it is read: the
 * database keeps no file without.
 */
export const toStoredFile = (row: StoredFileRow): StoredFile => ({
  mime: row.mime,
  size: row.size,
  url: row.url!,
  updatedAt: row.updated_at.toISOString(),
});
