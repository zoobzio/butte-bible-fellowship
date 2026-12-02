import type {
  PersonBio,
  PersonBody,
  PersonQuery,
  PersonRecord,
  PersonSort,
} from "@bbf/schema/types";
import type { Resolver } from "open-apiary";
import type { ChangesProvider } from "../types/changes";
import type { AdminDatabase } from "../types/database";
import type { PeopleProvider } from "../types/people";

import { toPersonArguments, toPersonRecord } from "@bbf/utils";
import { Provider } from "open-apiary";

import { STAFF_FOLDER } from "../constants/pictures";
import { TIME_ZONE } from "../constants/time";
import { ChangesContract, PeopleContract } from "../contracts/admin";
import { ConnectionContract } from "../contracts/connection";
import { PicturesContract } from "../contracts/pictures";
import { PersonNotFound } from "../exceptions/records";
import { toDaySearch, toListing, toTextSearch } from "../utils/listing";
import { pictures } from "../utils/pictures";

/** The text columns of a person, each filtered by the text operators. */
const TEXT_COLUMNS = [
  "name",
  "title",
  "email",
  "phone",
  "summary",
  "address",
  "photo",
] as const;

/** The day columns of a person, by the name the list query gives each. */
const DAY_COLUMNS = { updated: "updatedAt", created: "createdAt" } as const;

/**
 * The search as the queries take it: null for each part left out, and the
 * church's time zone, which decides what day a person was changed on.
 */
const toSearch = (query: PersonQuery) => ({
  q: query.q === undefined || query.q === "" ? null : query.q,
  role_is: query.roleIs ?? null,
  role_not: query.roleNot ?? null,
  ...toTextSearch(TEXT_COLUMNS, query),
  tz: TIME_ZONE,
  ...toDaySearch(DAY_COLUMNS, query),
});

/**
 * The column of the row each sort key names.
 */
const SORT_COLUMNS: Record<PersonSort, string> = {
  name: "name",
  role: "role",
  title: "title",
  email: "email",
  phone: "phone",
  birthday: "birthday",
  createdAt: "created_at",
  updatedAt: "updated_at",
};

/**
 * The order as the list query takes it: the column asked for, ascending
 * unless told otherwise. Asked for nothing, null: a search then lists the
 * nearest first, and otherwise the list's own order holds, by role, then by
 * last name, which the query falls back to after any sort.
 */
const toOrder = (query: PersonQuery) => ({
  sort: query.sort === undefined ? null : SORT_COLUMNS[query.sort],
  direction: query.direction ?? "asc",
});

/** The people of the church, over the queries of the database. */
export default class DatabasePeople extends Provider implements PeopleProvider {
  static readonly contract = PeopleContract;

  private readonly db: AdminDatabase["admin"];
  private readonly changes: ChangesProvider;
  private readonly photos: ReturnType<typeof pictures<PersonRecord>>;

  constructor(ctx: Resolver) {
    super(ctx);
    this.db = ctx.resolve(ConnectionContract).admin.admin;
    this.changes = ctx.resolve(ChangesContract);
    this.photos = pictures<PersonRecord>(
      ctx.resolve(PicturesContract),
      {
        folder: STAFF_FOLDER,
        fetch: (id) => this.find(id),
        set: (id, photo) => this.setPhoto(id, photo),
        of: (record) => record.photo,
      },
      () => this.log,
    );
  }

  /** A person, or nothing where no one has the id. */
  private async find(id: number): Promise<PersonRecord | null> {
    const row = await this.db.people.fetch.first({ id });
    return row === null ? null : toPersonRecord(row);
  }

  /** The person a write left, or the error of one that is not there. */
  private found(id: number, record: PersonRecord | null): PersonRecord {
    if (record === null) {
      throw new PersonNotFound({ id }, "Person not found");
    }
    return record;
  }

  /**
   * A person's photo, written on its own: the URL it is read at, or null
   * for none. Their details and their bio stay as they are.
   */
  private async setPhoto(
    id: number,
    photo: string | null,
  ): Promise<PersonRecord | null> {
    const written = await this.db.people.photo.first({ id, photo });
    return written === null ? null : this.find(id);
  }

  async list(query: PersonQuery) {
    const since = await this.changes.mark("people");
    if (query.since === since) return null;
    const search = { ...toSearch(query), ...toOrder(query) };
    const listing = await toListing(
      query,
      (window) => this.db.people.list({ ...search, ...window }),
      toPersonRecord,
    );
    return { ...listing, since };
  }

  async fetch(id: number) {
    return this.found(id, await this.find(id));
  }

  async create(body: PersonBody) {
    const written = await this.db.people.create.one(toPersonArguments(body));
    this.log.info("people.created", { id: written.id });
    return this.fetch(written.id);
  }

  async update(id: number, body: PersonBody) {
    const written = await this.db.people.update.first({
      ...toPersonArguments(body),
      id,
    });
    return this.found(id, written === null ? null : await this.find(id));
  }

  async setBio(id: number, body: PersonBio) {
    const written = await this.db.people.bio.first({
      id,
      bio: body.bio ?? null,
    });
    return this.found(id, written === null ? null : await this.find(id));
  }

  async setAvatar(id: number, file: File) {
    return this.found(id, await this.photos.replace(id, file));
  }

  async clearAvatar(id: number) {
    return this.found(id, await this.photos.clear(id));
  }

  async remove(id: number) {
    const current = await this.fetch(id);
    if ((await this.db.people.delete({ id })) === 0) {
      throw new PersonNotFound({ id }, "Person not found");
    }
    this.log.info("people.removed", { id });
    await this.photos.discard(current.photo);
  }
}
