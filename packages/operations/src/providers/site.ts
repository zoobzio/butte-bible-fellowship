import type { Resolver } from "open-apiary";
import type { WebDatabase } from "../types/database";
import type { SiteProvider } from "../types/web";

import {
  toAppearance,
  toChurchEvent,
  toSermon,
  toStaffMember,
} from "@bbf/utils";

import { ConnectionContract } from "../contracts/connection";
import { SiteContract } from "../contracts/web";
import { EventNotFound, SermonNotFound } from "../exceptions/records";
import { churchDate } from "../utils/time";

/**
 * What the site reads, over the queries of the `web` role: each runs as
 * that role, which is granted what the site shows and no more.
 */
export default class PublishedSite implements SiteProvider {
  static readonly contract = SiteContract;

  private readonly db: WebDatabase["web"];

  constructor(ctx: Resolver) {
    this.db = ctx.resolve(ConnectionContract).web.web;
  }

  async appearance() {
    const row = await this.db.appearance.fetch.first();
    return row === null ? { patch: {}, input: {} } : toAppearance(row);
  }

  async events(from: string = churchDate(new Date())) {
    const rows = await this.db.events.list({ from });
    return rows.map(toChurchEvent);
  }

  async event(slug: string) {
    const row = await this.db.events.fetch.first({ slug });
    if (row === null) throw new EventNotFound("Event not found");
    return toChurchEvent(row);
  }

  async sermons(limit: number) {
    const rows = await this.db.sermons.list({ limit });
    return rows.map(toSermon);
  }

  async sermon(slug: string) {
    const row = await this.db.sermons.fetch.first({ slug });
    if (row === null) throw new SermonNotFound("Sermon not found");
    return toSermon(row);
  }

  async staff() {
    const rows = await this.db.staff.list();
    return rows.map(toStaffMember);
  }
}
