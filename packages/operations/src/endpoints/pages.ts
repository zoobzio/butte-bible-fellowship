// The endpoints of the site's own over its pages. The pages themselves,
// what each is made of and every write of one, are the preset's, under
// `/pages`; here is the reading of them the admin's list shows.
import { pageBranch, pageSearch } from "@bbf/schema";
import { NotFoundException, apiary } from "open-apiary";

import { PageBranchesContract } from "../contracts/admin";

/**
 * One branch of the tree of the pages, as the admin lists them: the
 * search of a list, which is its body. It reads and writes nothing, and
 * is a `POST` for the body alone. Asked with the mark the pages were last
 * read at, and no page was made, written or removed since, the answer is
 * null: nothing is listed.
 */
export const postPagesSearch = apiary
  .POST("/pages/search", { body: pageSearch }, pageBranch.nullable())
  .handle((ctx, input) => ctx.resolve(PageBranchesContract).branch(input.body))
  // A search makes nothing: it answers as a read does.
  .withStatus(200)
  .withExceptions(NotFoundException)
  .withScopes("pages:read")
  .withTags("pages")
  .withSpec({
    summary: "Search a branch of the pages",
    description:
      "One branch of the tree of the site's pages, as an address reads: the pages under the page at the `path` of the body, searched, filtered and sorted as the body asks. Each page the search finds is among the `files`, and each that holds pages the search lists is among the `folders`, to be asked for by its own address in turn: a page that holds others is both. At `/` the home page is a file too, beside the pages under it. A search finds pages anywhere in the tree, and a folder leads to those it finds, however deep. It reads and writes nothing, and may be sent again. Send the `since` of the last answer to ask whether it still stands: when no page was made, written or removed since, the answer is `null`. `GET /pages` is the tree whole, as it stands.",
  });
