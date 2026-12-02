import type { AppearanceBody, AppearanceRecord } from "@bbf/schema/types";
import type { Resolver } from "open-apiary";
import type { AdminDatabase } from "../types/database";
import type { AppearanceProvider } from "../types/site";

import { toAppearanceArguments, toAppearanceRecord } from "@bbf/utils";
import { NotFoundException } from "open-apiary";

import { AppearanceContract } from "../contracts/admin";
import { ConnectionContract } from "../contracts/connection";

/** How the site looks over what its theme says, over its one row. */
export default class DatabaseAppearance implements AppearanceProvider {
  static readonly contract = AppearanceContract;

  private readonly db: AdminDatabase["admin"];

  constructor(ctx: Resolver) {
    this.db = ctx.resolve(ConnectionContract).admin.admin;
  }

  /** What is then set, or the error of a row that is missing. */
  private async after(written: unknown): Promise<AppearanceRecord> {
    const row =
      written === null ? null : await this.db.appearance.fetch.first();
    if (row === null) throw new NotFoundException("Appearance not found");
    return toAppearanceRecord(row);
  }

  fetch() {
    return this.after(undefined);
  }

  async update(body: AppearanceBody) {
    return this.after(
      await this.db.appearance.update.first(toAppearanceArguments(body)),
    );
  }
}
