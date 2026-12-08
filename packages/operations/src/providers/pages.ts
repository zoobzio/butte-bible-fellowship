import type { PageSearch, PageSort } from "@bbf/schema/types";
import type { Resolver } from "open-apiary";
import type { AdminDatabase } from "../types/database";
import type { PageBranchesProvider } from "../types/pages";

import { toPageEntry } from "@bbf/utils";
import { NotFoundException } from "open-apiary";

import { TIME_ZONE } from "../constants/time";
import { PageBranchesContract } from "../contracts/admin";
import { ConnectionContract } from "../contracts/connection";
import { toDaySearch, toFilters, toTextSearch } from "../utils/listing";

/** The text columns of a page, each filtered by the text operators. */
const TEXT_COLUMNS = ["title", "slug", "kind"] as const;

/** The day columns of a page, by the name the branch query gives each. */
const DAY_COLUMNS = { updated: "updatedAt" } as const;

/** The column of the row each sort key names. */
const SORT_COLUMNS: Record<PageSort, string> = {
  position: "position",
  title: "title",
  slug: "slug",
  status: "status",
  kind: "kind",
  createdAt: "created_at",
  updatedAt: "updated_at",
};

/**
 * An address as a page has one: no slash at its end, unless it is the
 * home page's.
 */
const toPath = (path: string): string => path.replace(/\/+$/, "") || "/";

/**
 * The search as the branch query takes it: null for each part left out,
 * and the church's time zone, which decides what day a page was written
 * on. Asked for no order, the pages are as the site has them, by position.
 */
const toSearch = (search: PageSearch) => {
  const filters = toFilters(search.filters);
  return {
    path: toPath(search.path),
    q: search.q === undefined || search.q === "" ? null : search.q,
    ...toTextSearch(TEXT_COLUMNS, filters),
    status_is: filters.statusIs ?? null,
    status_not: filters.statusNot ?? null,
    nav_is: filters.navIs ?? null,
    nav_not: filters.navNot ?? null,
    tz: TIME_ZONE,
    ...toDaySearch(DAY_COLUMNS, filters),
    sort: SORT_COLUMNS[search.sort?.field ?? "position"],
    direction: search.sort?.direction ?? "asc",
  };
};

/**
 * The pages of the site as the admin lists them, over queries of the
 * site's own on the table of the preset, run as the `admin` role.
 */
export default class DatabasePageBranches implements PageBranchesProvider {
  static readonly contract = PageBranchesContract;

  private readonly db: AdminDatabase["admin"];

  constructor(ctx: Resolver) {
    this.db = ctx.resolve(ConnectionContract).admin.admin;
  }

  // The mark is read before the branch: a write that lands between the
  // two is then in the branch and not in the mark, and costs the next
  // poll a read it did not need, where the other order would lose it.
  async branch(search: PageSearch) {
    const since = (await this.db.pages.mark.first())?.version ?? "0";
    if (search.since === since) return null;
    const [own, ...under] = await this.db.pages.branch(toSearch(search));
    if (own === undefined) {
      throw new NotFoundException(`No page at ${toPath(search.path)}`);
    }
    // Every page is an item where it stands, and one that holds others is
    // a folder there too. The home page stands nowhere but the top, so it
    // is an item of its own branch, ahead of the pages under it.
    const top = own.parent_id === null ? [own] : [];
    return {
      folders: under.filter((row) => row.count > 0).map(toPageEntry),
      files: [...top, ...under].filter((row) => row.found).map(toPageEntry),
      since,
    };
  }
}
