import type { Component } from "vue";

import type { DrawnPage } from "@bbf/schema/types";
import type { Block, Service } from "@zoobzio/blocks";

import { drawnPage } from "@bbf/schema";
import { BlocksService } from "@zoobzio/blocks";
import { readPage } from "@zoobzio/pages";

import { reactive, useAsyncData, useRoute } from "#imports";
import { useSiteAdapters } from "#layers/bbf/app/composables/blocks";
import { SITE_KINDS } from "#layers/bbf/shared/constants/pages";
import { useApi } from "~/composables/api";
import { found } from "~/composables/page";

/** A part of a page as it is drawn: its name, and the blocks it holds. */
export interface DrawnRegion {
  name: string;
  service: Service;
}

/** A page read through its kind: what its layout is handed, and its parts. */
export interface Drawing {
  kind: string;
  config: unknown;
  lists: Record<string, Block[]>;
  regions: DrawnRegion[];
}

/**
 * A page of the site, the route's unless one is named: what it is made
 * of, and what each of its blocks draws, in the one read. Nothing for a
 * path no page is on the site at.
 */
export const useDrawnPage = (page?: string) => {
  const api = useApi();
  const path = page ?? useRoute().path;

  return useAsyncData(`drawn:${path}`, async (): Promise<DrawnPage | null> => {
    const read = await found(() => api.web.pages.drawn({ query: { path } }));
    return read === null ? null : drawnPage.parse(read);
  });
};

/**
 * A page as its layout draws it: its settings through its kind, and a
 * blocks service over each of its parts. Each service starts with what
 * the API answered its blocks with, and as one that has fetched them: the
 * page came with every block answered, and nothing is asked for again, on
 * the server or once the visitor has it. Nothing for a page whose kind
 * the site has none of, or whose settings its kind does not read.
 */
export const useDrawing = (page: DrawnPage): Drawing | null => {
  const adapters = useSiteAdapters();
  const reading = readPage(SITE_KINDS, page);
  if (!reading.ok) return null;

  const lists: Record<string, Block[]> = reading.regions;
  return {
    kind: reading.kind.key,
    config: reading.config,
    lists,
    regions: Object.entries(lists).map(([name, blocks]) => ({
      name,
      service: new BlocksService(
        `page-${page.id}-${name}`,
        {},
        reactive({
          blocks,
          entries: page.entries[name] ?? {},
          loading: false,
          initialized: true,
        }),
        { adapters },
      ),
    })),
  };
};

/** The layout that draws a kind of page, of those given, or none. */
export const useLayout = (
  layouts: Record<string, Component>,
  drawing: Drawing | null,
): Component | null =>
  drawing === null ? null : (layouts[drawing.kind] ?? null);
