import type { ContentSort, FolderBody, FolderSort } from "@bbf/schema/types";
import type { Resolver } from "open-apiary";
import type {
  FolderRefusal,
  FoldersQuery,
  FoldersProvider,
} from "../types/content";
import type { AdminDatabase } from "../types/database";

import { toFolderArguments, toFolderRecord } from "@bbf/utils";

import { FOLDER_REFUSALS } from "../constants/folders";
import { FoldersContract } from "../contracts/admin";
import { ConnectionContract } from "../contracts/connection";
import { orRefused } from "../utils/conflicts";

/**
 * The column of the row each sort key names.
 */
const SORT_COLUMNS: Record<FolderSort, string> = {
  name: "name",
  size: "size",
  createdAt: "created_at",
  updatedAt: "updated_at",
};

/**
 * What the folders are sorted by under each column the pages sort by: their
 * name under the title, and what they show under a column of their own.
 * Under any other, a folder has nothing to be sorted by, and the folders
 * stay in their own order, by name.
 */
const FOLDER_SORTS: Partial<Record<ContentSort, FolderSort>> = {
  title: "name",
  size: "size",
  createdAt: "createdAt",
  updatedAt: "updatedAt",
};

/** The folders of the content, over the queries of the database. */
export default class DatabaseFolders implements FoldersProvider {
  static readonly contract = FoldersContract;

  private readonly db: AdminDatabase["admin"];

  constructor(ctx: Resolver) {
    this.db = ctx.resolve(ConnectionContract).admin.admin;
  }

  async list(parent: number | undefined, query: FoldersQuery = {}) {
    const sort =
      query.sort === undefined ? undefined : FOLDER_SORTS[query.sort];
    const rows = await this.db.folders.list({
      parent_id: parent ?? null,
      q: query.q === undefined || query.q === "" ? null : query.q,
      sort: sort === undefined ? null : SORT_COLUMNS[sort],
      direction: query.direction ?? "asc",
    });
    return rows.map(toFolderRecord);
  }

  async fetch(id: number) {
    const row = await this.db.folders.fetch.first({ id });
    return row === null ? null : toFolderRecord(row);
  }

  create(body: FolderBody, parent?: number) {
    return orRefused(FOLDER_REFUSALS, async () => {
      const written = await this.db.folders.create.first(
        toFolderArguments(body, parent),
      );
      return written === null ? null : this.fetch(written.id);
    });
  }

  update(id: number, body: FolderBody) {
    return orRefused(FOLDER_REFUSALS, async () => {
      const written = await this.db.folders.update.first({
        id,
        name: body.name,
      });
      return written === null ? null : this.fetch(id);
    });
  }

  setParent(id: number, parent?: number) {
    return orRefused(FOLDER_REFUSALS, async () => {
      if ((await this.fetch(id)) === null) return "missing" as const;
      const written = await this.db.folders.parent.first({
        id,
        parent_id: parent ?? null,
      });
      return written === null
        ? ("refused" as const)
        : ((await this.fetch(id)) ?? ("missing" as const));
    });
  }

  async remove(id: number): Promise<true | FolderRefusal> {
    if ((await this.fetch(id)) === null) return "missing";
    const deleted = await this.db.folders.delete({ id });
    return deleted > 0 ? true : "refused";
  }
}
