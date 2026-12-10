import type { ContentLocation } from "@bbf/schema/types";
import type { Resolver } from "open-apiary";
import type { WebDatabase } from "../types/database";
import type { SiteProvider } from "../types/web";

import {
  toAboutDocument,
  toAppearance,
  toChurchEvent,
  toConnectDocument,
  toContentDocument,
  toSermon,
  toStaffMember,
  toStoredFile,
} from "@bbf/utils";
import { NotFoundException } from "open-apiary";

import { ConnectionContract } from "../contracts/connection";
import { SiteContract } from "../contracts/web";
import { ContentNotFound } from "../exceptions/content";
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

  async about() {
    const row = await this.db.about.fetch.first();
    if (row === null) throw new NotFoundException("Page not found");
    return toAboutDocument(row);
  }

  async connect() {
    const row = await this.db.connect.fetch.first();
    if (row === null) throw new NotFoundException("Page not found");
    return toConnectDocument(row);
  }

  async page(slug: string) {
    const row = await this.db.content.fetch.first({ slug });
    if (row === null) throw new ContentNotFound("Page not found");
    return toContentDocument(row);
  }

  async file(path: ContentLocation) {
    const row = await this.db.content.file.first({
      path: JSON.stringify(path),
    });
    if (row === null) throw new ContentNotFound("File not found");
    return toStoredFile(row);
  }
}
