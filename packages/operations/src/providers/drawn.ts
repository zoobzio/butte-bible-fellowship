import type { BlockEntry, BlockType } from "@bbf/schema/types";
import type { Resolver } from "open-apiary";
import type { DrawnPagesProvider } from "../types/blocks";
import type { WebDatabase } from "../types/database";

import { BLOCKS } from "@bbf/schema";
import {
  toChurchEvent,
  toEventsProps,
  toHeaderProps,
  toHeroProps,
  toProseProps,
  toSermon,
  toSermonsProps,
} from "@bbf/utils";
import { toPublishedPageArguments } from "@zoobzio/utils/dao";
import { toPublishedPage } from "@zoobzio/utils/dto";
import { BadRequestException, NotFoundException } from "open-apiary";
import { z } from "zod";

import { ConnectionContract } from "../contracts/connection";
import { DrawnPagesContract } from "../contracts/web";
import { churchDate } from "../utils/time";

/** Whether the site has a block of a type. */
const known = (type: string): type is BlockType => Object.hasOwn(BLOCKS, type);

/**
 * The pages of the site as the site draws them, over the queries of the
 * `web` role and the preset's queries of the published pages, run as it:
 * a block that lists the church's records lists what the site shows.
 */
export default class DrawnPages implements DrawnPagesProvider {
  static readonly contract = DrawnPagesContract;

  private readonly db: WebDatabase;

  constructor(ctx: Resolver) {
    this.db = ctx.resolve(ConnectionContract).web;
  }

  /**
   * What a block's renderer draws, by its type: what was written of it,
   * and for one that lists records, the records as they stand.
   */
  private async props(type: BlockType, payload: unknown): Promise<unknown> {
    switch (type) {
      case "hero":
        return toHeroProps(BLOCKS.hero.payload.parse(payload));
      case "header":
        return toHeaderProps(BLOCKS.header.payload.parse(payload));
      case "prose":
        return toProseProps(BLOCKS.prose.payload.parse(payload));
      case "events": {
        const block = BLOCKS.events.payload.parse(payload);
        const from = churchDate(new Date());
        const rows = await this.db.web.events.list({ from });
        return toEventsProps(block, rows.map(toChurchEvent), from);
      }
      case "sermons": {
        const block = BLOCKS.sermons.payload.parse(payload);
        const rows = await this.db.web.sermons.list({ limit: block.limit });
        return toSermonsProps(block, rows.map(toSermon));
      }
    }
  }

  async answer(type: string, payload: unknown) {
    if (!known(type)) {
      throw new BadRequestException(`The site has no block of type ${type}`);
    }
    try {
      return await this.props(type, payload);
    } catch (error) {
      if (error instanceof z.ZodError) {
        throw new BadRequestException(z.prettifyError(error));
      }
      throw error;
    }
  }

  /** A block of a page, answered or marked with why it was not. */
  private async entry(type: string, payload: unknown): Promise<BlockEntry> {
    try {
      const props = await this.answer(type, payload);
      return { status: "ready", props, error: null };
    } catch (error) {
      return {
        status: "failed",
        props: null,
        error: error instanceof Error ? error.message : String(error),
      };
    }
  }

  // Every block of the page is asked before any is awaited, so a page of
  // many takes as long as its slowest.
  async drawn(path: string) {
    const row = await this.db.pages.published.resolve.first(
      toPublishedPageArguments({ path }),
    );
    if (row === null) throw new NotFoundException(`No page at ${path}`);
    const page = toPublishedPage(row);
    const entries = await Promise.all(
      Object.entries(page.regions).map(async ([name, blocks]) => {
        const answered = await Promise.all(
          blocks.map(
            async (block) =>
              [block.id, await this.entry(block.type, block.payload)] as const,
          ),
        );
        return [name, Object.fromEntries(answered)] as const;
      }),
    );
    return { ...page, entries: Object.fromEntries(entries) };
  }
}
