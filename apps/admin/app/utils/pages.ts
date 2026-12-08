import type { PageBranch, PageEntry, PageSearch } from "@bbf/schema/types";

import type {
  ExplorerFetchParams,
  ExplorerFetchResult,
  ExplorerFolder,
} from "~/types/pages";

import { HOME_KEY } from "~/constants/pages";

/** What a search of the pages is sent as: its body, before its defaults. */
export type PageSearchBody = Partial<PageSearch>;

/**
 * The address of the page a path of the tree names: the home page's for
 * its key alone, and the slugs after it, each a step, for a page under
 * it. Nothing for the top of the tree, which is over the home page and is
 * no page.
 */
export const toPagePath = (path: readonly string[]): string | undefined => {
  const [home, ...slugs] = path;
  if (home !== HOME_KEY) return undefined;
  return `/${slugs.join("/")}`;
};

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
 * What the tree asks the API for of one branch: the address of its page,
 * the free text as `q`, a clause for each column filter, and the sort
 * once a column is sorted. Unsorted, the pages stand as the site has
 * them. Nothing for the top of the tree, which is not asked for.
 */
export const toPageSearch = ({
  path,
  sortField,
  sortDirection,
  query,
  filters,
}: ExplorerFetchParams): PageSearchBody | undefined => {
  const at = toPagePath(path);
  if (at === undefined) return undefined;
  const clauses = toClauses(filters);
  return {
    path: at,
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
 * A page that holds others as the tree shows it: a folder, by its slug,
 * or by the home page's key, named by its title, with how many pages it
 * opens onto and what its row shows of it.
 */
export const toPageFolder = (page: PageEntry): ExplorerFolder<PageEntry> => ({
  key: page.parentId === null ? HOME_KEY : page.slug,
  label: page.title,
  count: page.count,
  values: page,
});

/** Whether a page opens onto others: it holds some the search lists. */
const holds = (page: PageEntry): boolean => page.count > 0;

/** The mark a branch was read at, where it came with one. */
const marked = (branch: PageBranch) =>
  branch.since === undefined ? {} : { since: branch.since };

/**
 * A branch as the tree takes it: the pages under its page, those that
 * hold others as folders, to be opened in turn, and the rest as files,
 * each in the order the API listed them among their own.
 */
export const toBranch = (
  branch: PageBranch,
): ExplorerFetchResult<PageEntry> => ({
  folders: branch.pages.filter(holds).map(toPageFolder),
  files: branch.pages.filter((page) => !holds(page)),
  ...marked(branch),
});

/**
 * The top of the tree: the home page alone, which every other page is
 * under. It is a folder whatever it holds, so that it is the one thing
 * the tree always shows, open or not.
 */
export const toTop = (branch: PageBranch): ExplorerFetchResult<PageEntry> => ({
  folders: [toPageFolder(branch.page)],
  files: [],
  ...marked(branch),
});
