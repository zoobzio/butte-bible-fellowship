import type {
  EventArticle,
  EventBody,
  EventQuery,
  EventRecord,
  EventSort,
  EventWindow,
} from "@bbf/schema/types";
import type { Resolver } from "open-apiary";
import type { AdminDatabase } from "../types/database";
import type { EventsProvider } from "../types/events";

import { LISTING_MAX_SIZE } from "@bbf/schema";
import { toEventArguments, toEventRecord } from "@bbf/utils";
import { Provider } from "open-apiary";

import { EVENT_FOLDER } from "../constants/pictures";
import { TIME_ZONE } from "../constants/time";
import { EventsContract } from "../contracts/admin";
import { ConnectionContract } from "../contracts/connection";
import { PicturesContract } from "../contracts/pictures";
import { EventNotFound } from "../exceptions/records";
import { toDaySearch, toListing, toTextSearch } from "../utils/listing";
import { pictures } from "../utils/pictures";

/** The text columns of an event, each filtered by the text operators. */
const TEXT_COLUMNS = ["title", "slug", "summary", "image"] as const;

/**
 * The day columns of an event, by the name the list query gives each: the
 * date it is held, and the days its row was changed and added.
 */
const DAY_COLUMNS = {
  date: "date",
  updated: "updatedAt",
  created: "createdAt",
} as const;

/**
 * The search as the query takes it: null for each part left out, and the
 * church's time zone, which decides what day an event was changed on.
 */
const toSearch = (query: Omit<EventWindow, "from" | "to">) => ({
  q: query.q === undefined || query.q === "" ? null : query.q,
  recurring_is: query.recurringIs ?? null,
  recurring_not: query.recurringNot ?? null,
  day_is: query.dayIs ?? null,
  day_not: query.dayNot ?? null,
  ...toTextSearch(TEXT_COLUMNS, query),
  tz: TIME_ZONE,
  ...toDaySearch(DAY_COLUMNS, query),
});

/**
 * The column of the row each sort key names.
 */
const SORT_COLUMNS: Record<EventSort, string> = {
  title: "title",
  slug: "slug",
  day: "day",
  date: "date",
  recurring: "recurring",
  start: "start_time",
  createdAt: "created_at",
  updatedAt: "updated_at",
};

/**
 * The order as the list query takes it: the column asked for, ascending
 * unless told otherwise. Asked for nothing, null: a search then lists the
 * nearest first, and otherwise the admin's order holds, the recurring
 * events Sunday first, then the one-offs by date, which the query falls
 * back to after any sort.
 */
const toOrder = (query: EventQuery) => ({
  sort: query.sort === undefined ? null : SORT_COLUMNS[query.sort],
  direction: query.direction ?? "asc",
});

/** The events of the church, over the queries of the database. */
export default class DatabaseEvents extends Provider implements EventsProvider {
  static readonly contract = EventsContract;

  private readonly db: AdminDatabase["admin"];
  private readonly images: ReturnType<typeof pictures<EventRecord>>;

  constructor(ctx: Resolver) {
    super(ctx);
    this.db = ctx.resolve(ConnectionContract).admin.admin;
    this.images = pictures<EventRecord>(
      ctx.resolve(PicturesContract),
      {
        folder: EVENT_FOLDER,
        fetch: (id) => this.find(id),
        set: (id, image) => this.setPicture(id, image),
        of: (record) => record.image,
      },
      () => this.log,
    );
  }

  /** An event, or nothing where none has the id. */
  private async find(id: number): Promise<EventRecord | null> {
    const row = await this.db.events.fetch.first({ id });
    return row === null ? null : toEventRecord(row);
  }

  /** The event a write left, or the error of one that is not there. */
  private found(record: EventRecord | null): EventRecord {
    if (record === null) throw new EventNotFound("Event not found");
    return record;
  }

  /**
   * An event's picture, written on its own: the URL it is read at, or null
   * for none. Its details and what is written about it stay as they are.
   */
  private async setPicture(
    id: number,
    image: string | null,
  ): Promise<EventRecord | null> {
    const written = await this.db.events.image.first({ id, image });
    return written === null ? null : this.find(id);
  }

  list(query: EventQuery) {
    const search = { ...toSearch(query), ...toOrder(query) };
    return toListing(
      query,
      (window) => this.db.events.list({ ...search, ...window }),
      toEventRecord,
    );
  }

  // A calendar lays out every one, so the search is read a page at a time
  // until the count each row carries is reached.
  async held(query: EventWindow) {
    const search = {
      ...toSearch(query),
      held_from: query.from,
      held_to: query.to,
      sort: null,
      direction: "asc",
      size: LISTING_MAX_SIZE,
    };
    const rows: Awaited<ReturnType<typeof this.db.events.list>> = [];
    for (;;) {
      const page = await this.db.events.list({
        ...search,
        offset: rows.length,
      });
      rows.push(...page);
      if (page.length === 0 || rows.length >= page[0]!.total) break;
    }
    return rows.map(toEventRecord);
  }

  async fetch(id: number) {
    return this.found(await this.find(id));
  }

  async create(body: EventBody) {
    const written = await this.db.events.create.one(toEventArguments(body));
    this.log.info("events.created", { id: written.id });
    return this.fetch(written.id);
  }

  async update(id: number, body: EventBody) {
    const written = await this.db.events.update.first({
      ...toEventArguments(body),
      id,
    });
    return this.found(written === null ? null : await this.find(id));
  }

  async setBody(id: number, article: EventArticle) {
    const written = await this.db.events.body.first({
      id,
      body: article.body ?? null,
    });
    return this.found(written === null ? null : await this.find(id));
  }

  async setImage(id: number, file: File) {
    return this.found(await this.images.replace(id, file));
  }

  async clearImage(id: number) {
    return this.found(await this.images.clear(id));
  }

  async remove(id: number) {
    const current = await this.fetch(id);
    if ((await this.db.events.delete({ id })) === 0) {
      throw new EventNotFound("Event not found");
    }
    this.log.info("events.removed", { id });
    await this.images.discard(current.image);
  }
}
