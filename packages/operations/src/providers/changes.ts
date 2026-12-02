import type { Resolver } from "open-apiary";
import type { ChangeSurface, ChangesProvider } from "../types/changes";
import type { AdminDatabase } from "../types/database";

import { ChangesContract } from "../contracts/admin";
import { ConnectionContract } from "../contracts/connection";

/** What the admin's lists have been through, as the database counts it. */
export default class DatabaseChanges implements ChangesProvider {
  static readonly contract = ChangesContract;

  private readonly db: AdminDatabase["admin"];

  constructor(ctx: Resolver) {
    this.db = ctx.resolve(ConnectionContract).admin.admin;
  }

  async mark(surface: ChangeSurface) {
    return (await this.db.changes.fetch.first({ surface }))?.version ?? "0";
  }
}
