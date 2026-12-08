import type { PageBranch, PageEntry, PageSearch } from "@bbf/schema/types";

import type {
  ExplorerFetchParams,
  ExplorerFetchResult,
  ExplorerFolder,
} from "~/types/pages";

/** What a search of the pages is sent as: its body, before its defaults. */
export type PageSearchBody = Partial<PageSearch>;

/**
 * The address a path of the tree names: its steps, each a slug, from the
 * home page down. The top of the tree is the home page's own address,
 * where the home page and the pages under it are.
 */
export const toPagePath = (path: readonly string[]): string =>
  `/${path.join("/")}`;

/**
 * A committed filter as the API takes it: a clause on the column, under
 * the operator the search committed. A filter with none is not sent: the
 * explorer commits each of a column under one, its default where none is
 * typed. Whether a menu lists a page is told as true or false, which the
 * search holds as text.
 */
const toClauses = (
  filters: ExplorerFetchParams["filters"],
): PageSearch["filters"] =>
  filters.flatMap(({ key, op, value }) =>
    op === undefined
      ? []
      : [
          {
            field: key,
            operator: op,
            value: key === "nav" ? value === "true" : value,
          } as PageSearch["filters"][number],
        ],
  );

/**
 * What the tree asks the API for of one branch: its address, the free
 * text as `q`, a clause for each column filter, and the sort once a
 * column is sorted. Unsorted, the pages stand as the site has them.
 */
export const toPageSearch = ({
  path,
  sortField,
  sortDirection,
  query,
  filters,
}: ExplorerFetchParams): PageSearchBody => {
  const clauses = toClauses(filters);
  return {
    path: toPagePath(path),
    ...(query === "" ? {} : { q: query }),
    ...(clauses.length === 0 ? {} : { filters: clauses }),
    ...(sortField === null
      ? {}
      : {
          sort: {
            field: sortField as NonNullable<PageSearch["sort"]>["field"],
            direction: sortDirection,
          },
        }),
  };
};

/**
 * A page that holds others as the tree shows it beside its own item: a
 * folder, by its slug, which is the step of the address the pages under
 * it share, and named by it, with how many pages it opens onto and what
 * its row shows of it.
 */
export const toPageFolder = (page: PageEntry): ExplorerFolder<PageEntry> => ({
  key: page.slug,
  label: page.slug,
  count: page.count,
  values: page,
});

/**
 * A branch as the tree takes it, which is as the API answers with it:
 * each page at the address an item, the home page among those of the top,
 * and each that holds others a folder too, to be opened in turn onto the
 * pages under it.
 */
export const toBranch = (
  branch: PageBranch,
): ExplorerFetchResult<PageEntry> => ({
  folders: branch.folders.map(toPageFolder),
  files: branch.files,
  ...(branch.since === undefined ? {} : { since: branch.since }),
});
