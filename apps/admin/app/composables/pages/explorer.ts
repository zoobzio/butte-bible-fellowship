import type { PageEntry } from "@bbf/schema/types";

import type { ExplorerFetch, ExplorerRefresh } from "~/types/pages";
import type { PageSearchBody } from "~/utils/pages";

import { pageBranch } from "@bbf/schema";
import { createExplorer, navigateTo, useRequest } from "#imports";
import { useApi } from "~/composables/api";
import { PAGES_EXPLORER } from "~/constants/pages";
import { answered } from "~/utils/listing";
import { toBranch, toPageSearch } from "~/utils/pages";

/** One branch of the pages, asked of the API: the search of it, as its body. */
const read = (body: PageSearchBody) =>
  useApi().pages.search({ body: body as never });

/** A branch as the tree takes it, from what the API answered. */
const placed = (data: unknown) => toBranch(pageBranch.parse(data));

/**
 * What a branch of the tree holds, over the API: the pages at an
 * address, searched, filtered and sorted as the tree is, each an item and
 * each that holds others a folder too. The top of the tree is the home
 * page's address. The explorer is wired at module scope, so the client is
 * asked for as each fetch is made.
 */
export const usePagesFetch = (): ExplorerFetch<PageEntry> => async (params) =>
  placed(await read(toPageSearch(params)));

/**
 * The poll of the tree's sync, over the same request as its fetch: a
 * branch, asked for with the mark it was last read at. The API answers
 * null where the pages still stand, and the branch as it now is, with the
 * mark to ask with next, where a page was made, written or removed.
 */
export const usePagesRefresh =
  (): ExplorerRefresh<PageEntry> =>
  async ({ since, ...params }) => {
    const data = await read({ ...toPageSearch(params), since });
    return answered(data) ? placed(data) : null;
  };

/**
 * The explorer of the site's pages: the config of the constants over the
 * API. The layer's factory names the columns from the prose as the
 * explorer is built in setup, in the visitor's locale.
 *
 * A page is opened from its row, onto the editor of what it is made of.
 *
 * The explorer syncs: each poll asks for every branch in view with the
 * mark it was last read at, and the API answers only where the pages
 * have changed since.
 */
export const usePagesExplorer = createExplorer<PageEntry>("pages", {
  ...PAGES_EXPLORER,
  fetch: usePagesFetch(),
  refresh: usePagesRefresh(),
  actions: {
    edit: {
      label: "admin.editor.edit",
      action: (record) => {
        navigateTo(`/pages/${record.id}`);
      },
    },
  },
});

/**
 * Loads the tree for the page it sits on. Every visit fetches: the tree's
 * state outlives the page, and the pages may have changed since. Its own
 * `init` fetches once only, so the first visit goes through it, and the
 * sort, the search and the pages that stand open are kept and asked for
 * again on the rest.
 */
export const usePagesRequest = (
  explorer: ReturnType<typeof usePagesExplorer>,
) =>
  useRequest(`explorer:${explorer.id}`, async () => {
    await (explorer.initialized ? explorer.fetch() : explorer.init());
    return true;
  });
