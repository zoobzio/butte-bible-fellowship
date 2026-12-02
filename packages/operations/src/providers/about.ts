import type { AboutArticle, AboutBody, AboutRecord } from "@bbf/schema/types";
import type { Resolver } from "open-apiary";
import type { AdminDatabase } from "../types/database";
import type { AboutProvider } from "../types/site";

import { toAboutArguments, toAboutRecord } from "@bbf/utils";
import { NotFoundException } from "open-apiary";

import { AboutContract } from "../contracts/admin";
import { ConnectionContract } from "../contracts/connection";

/** The site's About Us page, over its one row. */
export default class DatabaseAbout implements AboutProvider {
  static readonly contract = AboutContract;

  private readonly db: AdminDatabase["admin"];

  constructor(ctx: Resolver) {
    this.db = ctx.resolve(ConnectionContract).admin.admin;
  }

  /** The page as it then is, or the error of a row that is missing. */
  private async after(written: unknown): Promise<AboutRecord> {
    const row = written === null ? null : await this.db.about.fetch.first();
    if (row === null) throw new NotFoundException("Page not found");
    return toAboutRecord(row);
  }

  fetch() {
    return this.after(undefined);
  }

  async update(body: AboutBody) {
    return this.after(await this.db.about.update.first(toAboutArguments(body)));
  }

  async setBody(article: AboutArticle) {
    return this.after(
      await this.db.about.body.first({ body: article.body ?? null }),
    );
  }
}
