import type { HomeArticle, HomeBody, HomeRecord } from "@bbf/schema/types";
import type { Resolver } from "open-apiary";
import type { AdminDatabase } from "../types/database";
import type { HomeProvider } from "../types/site";

import { toHomeArguments, toHomeRecord } from "@bbf/utils";
import { NotFoundException, Provider } from "open-apiary";

import { HOME_FOLDER, HOME_PICTURE } from "../constants/pictures";
import { HomeContract } from "../contracts/admin";
import { ConnectionContract } from "../contracts/connection";
import { PicturesContract } from "../contracts/pictures";
import { pictures } from "../utils/pictures";

/**
 * The site's home page, over its one row. The picture of its hero is kept
 * apart from the rest of the pictures, and nothing names it: there is one
 * home page.
 */
export default class DatabaseHome extends Provider implements HomeProvider {
  static readonly contract = HomeContract;

  private readonly db: AdminDatabase["admin"];
  private readonly images: ReturnType<typeof pictures<HomeRecord>>;

  constructor(ctx: Resolver) {
    super(ctx);
    this.db = ctx.resolve(ConnectionContract).admin.admin;
    this.images = pictures<HomeRecord>(
      ctx.resolve(PicturesContract),
      {
        folder: HOME_FOLDER,
        fetch: () => this.find(),
        set: (_id, url) => this.setPicture(url),
        of: (record) => record.heroImage,
      },
      () => this.log,
    );
  }

  private async find(): Promise<HomeRecord | null> {
    const row = await this.db.home.fetch.first();
    return row === null ? null : toHomeRecord(row);
  }

  /** The page a write left, or the error of a row that is missing. */
  private found(record: HomeRecord | null): HomeRecord {
    if (record === null) throw new NotFoundException("Page not found");
    return record;
  }

  /** The URL of its hero's picture, on its own, or none to leave it without. */
  private async setPicture(image: string | null): Promise<HomeRecord | null> {
    const written = await this.db.home.image.first({ image });
    return written === null ? null : this.find();
  }

  async fetch() {
    return this.found(await this.find());
  }

  async update(body: HomeBody) {
    const written = await this.db.home.update.first(toHomeArguments(body));
    return this.found(written === null ? null : await this.find());
  }

  async setBody(article: HomeArticle) {
    const written = await this.db.home.body.first({
      body: article.body ?? null,
    });
    return this.found(written === null ? null : await this.find());
  }

  async setImage(file: File) {
    return this.found(await this.images.replace(HOME_PICTURE, file));
  }

  async clearImage() {
    return this.found(await this.images.clear(HOME_PICTURE));
  }
}
