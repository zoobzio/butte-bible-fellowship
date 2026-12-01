import type {
  ConnectArticle,
  ConnectBody,
  ConnectRecord,
} from "@bbf/schema/types";
import type { Resolver } from "open-apiary";
import type { AdminDatabase } from "../types/database";
import type { ConnectService } from "../types/site";

import { toConnectArguments, toConnectRecord } from "@bbf/utils";
import { NotFoundError } from "open-apiary";

import { ConnectContract } from "../contracts/admin";
import { ConnectionContract } from "../contracts/connection";

/** The site's connect page, over its one row. */
export default class DatabaseConnect implements ConnectService {
  static readonly contract = ConnectContract;

  private readonly db: AdminDatabase["admin"];

  constructor(ctx: Resolver) {
    this.db = ctx.resolve(ConnectionContract).admin.admin;
  }

  /** The page as it then is, or the error of a row that is missing. */
  private async after(written: unknown): Promise<ConnectRecord> {
    const row = written === null ? null : await this.db.connect.fetch.first();
    if (row === null) throw new NotFoundError("Page not found");
    return toConnectRecord(row);
  }

  fetch() {
    return this.after(undefined);
  }

  async update(body: ConnectBody) {
    return this.after(
      await this.db.connect.update.first(toConnectArguments(body)),
    );
  }

  async setBody(article: ConnectArticle) {
    return this.after(
      await this.db.connect.body.first({ body: article.body ?? null }),
    );
  }
}
