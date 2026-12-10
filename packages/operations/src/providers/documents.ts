import type {
  ContentArticle,
  ContentBody,
  ContentQuery,
  ContentSort,
} from "@bbf/schema/types";
import type { Resolver } from "open-apiary";
import type { DocumentsProvider } from "../types/content";
import type { AdminDatabase } from "../types/database";

import {
  toContentArguments,
  toContentDraftArguments,
  toContentFileArguments,
  toContentRecord,
} from "@bbf/utils";

import { CONTENT_REFUSALS } from "../constants/folders";
import { TIME_ZONE } from "../constants/time";
import { DocumentsContract } from "../contracts/admin";
import { ConnectionContract } from "../contracts/connection";
import { orRefused } from "../utils/conflicts";
import { toDaySearch, toTextSearch } from "../utils/listing";

/** The text columns of a page, each filtered by the text operators. */
const TEXT_COLUMNS = ["title", "slug", "mime"] as const;

/** The day columns of a page, by the name the list query gives each. */
const DAY_COLUMNS = { updated: "updatedAt" } as const;

/**
 * The search as the list query takes it: null for each part left out, and
 * the church's time zone, which decides what day a page was changed on.
 */
const toSearch = (query: ContentQuery) => ({
  q: query.q === undefined || query.q === "" ? null : query.q,
  ...toTextSearch(TEXT_COLUMNS, query),
  tz: TIME_ZONE,
  ...toDaySearch(DAY_COLUMNS, query),
});

/**
 * The column of the row each sort key names.
 */
const SORT_COLUMNS: Record<ContentSort, string> = {
  title: "title",
  slug: "slug",
  mime: "mime",
  size: "size",
  createdAt: "created_at",
  updatedAt: "updated_at",
};

/**
 * The order as the list query takes it: the column asked for, ascending
 * unless told otherwise. Asked for nothing, null: a search then lists the
 * nearest first, and otherwise the admin's order holds, the pages by their
 * title, which the query falls back to after any sort.
 */
const toOrder = (query: ContentQuery) => ({
  sort: query.sort === undefined ? null : SORT_COLUMNS[query.sort],
  direction: query.direction ?? "asc",
});

/** The pages of the content, over the queries of the database. */
export default class DatabaseDocuments implements DocumentsProvider {
  static readonly contract = DocumentsContract;

  private readonly db: AdminDatabase["admin"];

  constructor(ctx: Resolver) {
    this.db = ctx.resolve(ConnectionContract).admin.admin;
  }

  async list(folder: number | undefined, query: ContentQuery) {
    const rows = await this.db.content.list({
      folder_id: folder ?? null,
      ...toSearch(query),
      ...toOrder(query),
    });
    return rows.map(toContentRecord);
  }

  async fetch(id: number) {
    const row = await this.db.content.fetch.first({ id });
    return row === null ? null : toContentRecord(row);
  }

  create(body: ContentBody, folder?: number) {
    return orRefused(CONTENT_REFUSALS, async () => {
      const written = await this.db.content.create.first(
        toContentDraftArguments(body, folder),
      );
      return written === null ? null : this.fetch(written.id);
    });
  }

  store(file: File, url: string, folder?: number) {
    return orRefused(CONTENT_REFUSALS, async () => {
      const written = await this.db.content.store.first(
        toContentFileArguments(file, url, folder),
      );
      return written === null ? null : this.fetch(written.id);
    });
  }

  update(id: number, body: ContentBody) {
    return orRefused(CONTENT_REFUSALS, async () => {
      const written = await this.db.content.update.first({
        ...toContentArguments(body),
        id,
      });
      return written === null ? null : this.fetch(id);
    });
  }

  async setBody(id: number, article: ContentArticle) {
    const written = await this.db.content.body.first({
      id,
      body: article.body ?? null,
    });
    return written === null ? null : this.fetch(id);
  }

  setFolder(id: number, folder?: number) {
    return orRefused(CONTENT_REFUSALS, async () => {
      const written = await this.db.content.folder.first({
        id,
        folder_id: folder ?? null,
      });
      return written === null ? null : this.fetch(id);
    });
  }

  async remove(id: number) {
    const deleted = await this.db.content.delete({ id });
    return deleted > 0;
  }
}
