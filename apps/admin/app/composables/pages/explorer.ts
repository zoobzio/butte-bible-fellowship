import type { PageEntry } from "@bbf/schema/types";

import type { ExplorerFetch, ExplorerRefresh } from "~/types/pages";
import type { PageSearchBody } from "~/utils/pages";

import { pageBranch } from "@bbf/schema";
import { createExplorer, useRequest } from "#imports";
import { useApi } from "~/composables/api";
import { HOME_KEY, PAGES_EXPLORER } from "~/constants/pages";
import { answered } from "~/utils/listing";
import { toBranch, toPageSearch, toTop } from "~/utils/pages";

/** One branch of the pages, asked of the API: the search of it, as its body. */
const read = (body: PageSearchBody) =>
  useApi().pages.search({ body: body as never });

/**
 * A branch as the tree takes it, from what the API answered. The top of
 * the tree is the home page itself, read from its own branch; any other
 * is the pages under its page.
 */
const placed = (data: unknown, top: boolean) => {
  const branch = pageBranch.parse(data);
  return top ? toTop(branch) : toBranch(branch);
};

/**
 * The search of a branch, and whether it is the top's: the top of the
 * tree is over the home page, and is read as the home page's own branch.
 */
const asked = (params: Parameters<ExplorerFetch<PageEntry>>[0]) => {
  const top = params.path.length === 0;
  const search = toPageSearch(top ? { ...params, path: [HOME_KEY] } : params);
  return { top, search };
};

/**
 * What a branch of the tree holds, over the API: the pages under one
 * page, searched, filtered and sorted as the tree is. The explorer is
 * wired at module scope, so the client is asked for as each fetch is
 * made. A path that names no page holds nothing.
 */
export const usePagesFetch = (): ExplorerFetch<PageEntry> => async (params) => {
  const { top, search } = asked(params);
  if (search === undefined) return { folders: [], files: [] };
  return placed(await read(search), top);
};

/**
 * The poll of the tree's sync, over the same request as its fetch: a
 * branch, asked for with the mark it was last read at. The API answers
 * null where the pages still stand, and the branch as it now is, with the
 * mark to ask with next, where a page was made, written or removed.
 */
export const usePagesRefresh =
  (): ExplorerRefresh<PageEntry> =>
  async ({ since, ...params }) => {
    const { top, search } = asked(params);
    if (search === undefined) return null;
    const data = await read({ ...search, since });
    return answered(data) ? placed(data, top) : null;
  };

/**
 * The explorer of the site's pages: the config of the constants over the
 * API. The layer's factory names the columns from the prose as the
 * explorer is built in setup, in the visitor's locale.
 *
 * The explorer syncs: each poll asks for every branch in view with the
 * mark it was last read at, and the API answers only where the pages
 * have changed since.
 */
export const usePagesExplorer = createExplorer<PageEntry>("pages", {
  ...PAGES_EXPLORER,
  fetch: usePagesFetch(),
  refresh: usePagesRefresh(),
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
