import type { SermonBatchQuery } from "@bbf/schema/types";
import type { Resolver } from "open-apiary";
import type { ChangesProvider } from "../types/changes";
import type { AdminDatabase } from "../types/database";
import type { SermonsProvider, YoutubeProvider } from "../types/sermons";

import { SERMON_CURSOR } from "@bbf/schema";
import { toSermonDetail, toSermonRecord } from "@bbf/utils";
import { Provider } from "open-apiary";

import { TIME_ZONE } from "../constants/time";
import {
  ChangesContract,
  SermonsContract,
  YoutubeContract,
} from "../contracts/admin";
import { ConnectionContract } from "../contracts/connection";
import { SermonNotFound } from "../exceptions/records";
import { toEntries } from "../utils/feed";
import { toDaySearch, toTextSearch } from "../utils/listing";

/** The text columns of a sermon, each filtered by the text operators. */
const TEXT_COLUMNS = ["title", "speaker", "summary"] as const;

/** The day column of a sermon: the day it was preached, a day as written. */
const DAY_COLUMNS = { date: "date" } as const;

/**
 * The search as the query takes it: null for each part left out. The day a
 * sermon was preached is a calendar day, so no time zone reads it.
 */
const toSearch = (query: SermonBatchQuery) => ({
  q: query.q === undefined || query.q === "" ? null : query.q,
  status_is: query.statusIs ?? null,
  status_not: query.statusNot ?? null,
  ...toTextSearch(TEXT_COLUMNS, query),
  ...toDaySearch(DAY_COLUMNS, query),
});

/**
 * Where a batch is read from, as the query takes it: the day and the id
 * the batch before ended on, or neither for the first.
 */
const toAfter = (cursor: string | undefined) => {
  const [, date, id] = SERMON_CURSOR.exec(cursor ?? "") ?? [];
  return date === undefined
    ? { after_date: null, after_id: null }
    : { after_date: date, after_id: Number(id) };
};

/** The sermons, over the queries of the database. */
export default class DatabaseSermons
  extends Provider
  implements SermonsProvider
{
  static readonly contract = SermonsContract;

  private readonly db: AdminDatabase["admin"];
  private readonly changes: ChangesProvider;
  private readonly youtube: YoutubeProvider;

  constructor(ctx: Resolver) {
    super(ctx);
    this.db = ctx.resolve(ConnectionContract).admin.admin;
    this.changes = ctx.resolve(ChangesContract);
    this.youtube = ctx.resolve(YoutubeContract);
  }

  // One sermon more than asked is read, to tell whether a batch follows.
  async batch(query: SermonBatchQuery) {
    const since = await this.changes.mark("sermons");
    if (query.since === since) return null;
    const rows = await this.db.sermons.batch({
      ...toAfter(query.cursor),
      ...toSearch(query),
      size: query.limit + 1,
    });
    const items = rows.slice(0, query.limit);
    const last = items.at(-1);
    return {
      items: items.map(toSermonRecord),
      cursor:
        rows.length > query.limit && last !== undefined
          ? `${last.date}.${last.id}`
          : null,
      since,
    };
  }

  async fetch(id: number) {
    const row = await this.db.sermons.fetch.first({ id });
    if (row === null) throw new SermonNotFound("Sermon not found");
    return toSermonDetail(row);
  }

  // Each recording is taken in as preached the Sunday it was published on
  // or before, in the church's time zone, and whatever was changed of a
  // sermon since it was added is kept.
  async sync() {
    const entries = toEntries(await this.youtube.videos(), TIME_ZONE);
    // Written out as JSON here: handed over as a list, the driver would
    // send it as a Postgres array, which the query cannot read as JSON.
    const added =
      entries.length === 0
        ? []
        : await this.db.sermons.import({ entries: JSON.stringify(entries) });
    this.log.info("sermons.synced", {
      found: entries.length,
      added: added.length,
    });
    return { found: entries.length, added: added.length };
  }
}
