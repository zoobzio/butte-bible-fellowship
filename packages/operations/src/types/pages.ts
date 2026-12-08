import type { PageBranch, PageSearch } from "@bbf/schema/types";

/**
 * The pages of the site as the admin lists them: a tree, read a branch at
 * a time, searched, filtered and sorted. It reads and never writes: the
 * pages themselves are the preset's, behind its own contract.
 */
export interface PageBranchesProvider {
  /**
   * The branch of the page at the search's `path`: the page, and the
   * pages under it that the search lists. Null where the search carries
   * the mark the pages still stand at. Throws where no page is at the
   * path.
   */
  branch(search: PageSearch): Promise<PageBranch | null>;
}
