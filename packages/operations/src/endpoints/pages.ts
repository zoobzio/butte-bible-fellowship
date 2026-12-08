// The endpoints of the site's own over its pages. The pages themselves,
// what each is made of and every write of one, are the preset's, under
// `/pages`; here is the reading of them the admin's list shows.
import { pageBranch, pageSearch, siteContent } from "@bbf/schema";
import { PagesContract } from "@zoobzio/operations/contracts";
import {
  PageNotFound,
  PageStale,
  PathTaken,
} from "@zoobzio/operations/exceptions";
import { page, pageContent, pageDraft, pagePath } from "@zoobzio/schema/wire";
import { BadRequestException, NotFoundException, apiary } from "open-apiary";
import { z } from "zod";

import { PageBranchesContract } from "../contracts/admin";

/**
 * What a page is to be made of, held to what the site can draw: a kind
 * the site has, the settings of that kind, and blocks of the types the
 * site has, each with a payload its type reads.
 *
 * @throws BadRequestException naming each part that is not.
 */
const drawable = (made: {
  kind: string;
  config: Record<string, unknown>;
  regions: Record<string, unknown[]>;
}) => {
  const content = siteContent.safeParse(made);
  if (!content.success) {
    throw new BadRequestException(z.prettifyError(content.error));
  }
  return content.data;
};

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

/*
 * The two writes of what a page is made of take the place of the
 * preset's, which take any kind and any block: the site holds a page to
 * the kinds and the blocks it can draw, and writes through the preset's
 * own provider.
 */

/** A page, made under another, of what the site can draw. */
export const postPages = apiary
  .POST("/pages", { body: pageDraft }, page)
  .handle((ctx, input) =>
    ctx
      .resolve(PagesContract)
      .create({ ...input.body, ...drawable(input.body) }),
  )
  .withExceptions(PageNotFound, PathTaken, BadRequestException)
  .withScopes("pages:write")
  .withTags("pages")
  .withSpec({
    summary: "Create a page",
    description:
      "Makes a draft under a page, after those there. Its `kind` is one the site has, its `config` the settings of that kind, and each block of its `regions` of a type the site has, with a payload the type reads: a page that is not is a 400, and nothing is made.",
  });

/** What a page is made of, written whole, of what the site can draw. */
export const putPagesByIdContent = apiary
  .PUT("/pages/{id}/content", { path: pagePath, body: pageContent }, page)
  .handle((ctx, input) =>
    ctx
      .resolve(PagesContract)
      .write(input.path.id, { ...input.body, ...drawable(input.body) }),
  )
  .withExceptions(PageNotFound, PageStale, BadRequestException)
  .withScopes("pages:write")
  .withTags("pages")
  .withSpec({
    summary: "Write what a page is made of",
    description:
      "Writes the kind, the config and the blocks of a page, whole, over the `revision` its caller read: a page written since is a 409 with the revision it has come to, and nothing is written. The `kind` is one the site has, the `config` the settings of that kind, and each block of a type the site has, with a payload the type reads: a page that is not is a 400.",
  });
