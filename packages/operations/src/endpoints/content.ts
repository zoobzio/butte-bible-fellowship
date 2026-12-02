// The endpoints over the content. Each is addressed to a path of the
// content, the names of the folders from the top down and last, for a
// document, its slug: the `path` of the query, its steps between slashes,
// each encoded as part of a URL, and left out or empty for the top.
import type { ContentLocation } from "@bbf/schema/types";

import {
  contentBody,
  contentEntry,
  contentPatch,
  contentQuery,
  contentRecord,
  contentResource,
  folderBody,
  folderRecord,
} from "@bbf/schema";
import { BadRequestException, apiary } from "open-apiary";
import { z } from "zod";

import { ContentContract } from "../contracts/admin";
import {
  ContentNotFound,
  FolderGone,
  FolderNotEmpty,
  MoveRefused,
  NameTaken,
  NotADocument,
} from "../exceptions/content";
import { toLocation } from "../utils/paths";

/** Where a request is addressed to. */
const at = z.object({
  path: z
    .string()
    .optional()
    .meta({
      description:
        "A path of the content: the names of the folders from the top down, and last, for a document, its slug, between slashes, each encoded as part of a URL. Left out or empty, the top.",
      examples: ["Sermon%20notes/Romans"],
    }),
});

/** A document or a folder: what a write of either answers with. */
const entry = z.union([contentRecord, folderRecord]);

/**
 * The path a request is addressed to: the top when it names none. A path
 * that could name nothing is a bad request.
 */
const locationOf = (path: string | undefined): ContentLocation => {
  const location = toLocation(path);
  if (location === undefined) throw new BadRequestException("Invalid path");
  return location;
};

/**
 * What the path names: a document, or a folder with what it holds, which
 * the query searches and sorts. Asked with the mark the content was last
 * read at, and nothing of it added, changed or removed since, the answer
 * is null: what the asker holds still stands.
 */
export const getContent = apiary
  .GET(
    "/content",
    { query: contentQuery.extend(at.shape) },
    contentResource.nullable(),
  )
  .handle((ctx, input) => {
    const { path, ...query } = input.query;
    return ctx.resolve(ContentContract).read(locationOf(path), query);
  })
  .withExceptions(BadRequestException, ContentNotFound)
  .withScopes("content:read")
  .withTags("content")
  .withSpec({
    summary: "Read a folder or a document",
    description:
      "Reads what `path` names. A document is answered with its record; a folder with the folders and the documents it holds, which the rest of the query searches and sorts. Left out, `path` names the top. Send the `since` of the last answer to ask whether it still stands: when nothing was added, changed or removed since, the answer is `null`.",
  });

/** A new document or a new folder, made in the folder the path names. */
export const postContent = apiary
  .POST("/content", { query: at, body: contentEntry }, entry)
  .handle((ctx, input) =>
    ctx
      .resolve(ContentContract)
      .create(locationOf(input.query.path), input.body),
  )
  .withExceptions(BadRequestException, ContentNotFound, NameTaken, FolderGone)
  .withScopes("content:write")
  .withTags("content")
  .withSpec({
    summary: "Make a document or a folder",
    description:
      "Makes a new document, from its metadata, or a new folder, from its name, in the folder `path` names. The answer is the record of what was made. A name already taken in that folder is a 409.",
  });

/**
 * What the path names, written anew where it stands: a document's
 * metadata, or a folder's name. Either may change the last step of its own
 * path. The top is neither, and is not written.
 */
export const putContent = apiary
  .PUT(
    "/content",
    { query: at, body: z.union([contentBody, folderBody]) },
    entry,
  )
  .handle((ctx, input) =>
    ctx
      .resolve(ContentContract)
      .update(locationOf(input.query.path), input.body),
  )
  .withExceptions(BadRequestException, ContentNotFound, NameTaken)
  .withScopes("content:write")
  .withTags("content")
  .withSpec({
    summary: "Write a document's metadata or a folder's name",
    description:
      "Replaces a document's metadata or a folder's name, where it stands. Either may change the last step of its own path: a document's slug, or a folder's name. The top is neither, and cannot be written.",
  });

/**
 * One part of what the path names, written on its own: where it is, moved
 * into another folder or to the top, or what is written on a document.
 */
export const patchContent = apiary
  .PATCH("/content", { query: at, body: contentPatch }, entry)
  .handle((ctx, input) => {
    const content = ctx.resolve(ContentContract);
    const path = locationOf(input.query.path);
    return "parent" in input.body
      ? content.move(path, input.body.parent)
      : content.write(path, input.body);
  })
  .withExceptions(
    BadRequestException,
    ContentNotFound,
    NameTaken,
    FolderGone,
    MoveRefused,
    NotADocument,
  )
  .withScopes("content:write")
  .withTags("content")
  .withSpec({
    summary: "Move a document or a folder, or write a document",
    description:
      "Writes one part of what `path` names. A body with a `parent` moves it into that folder, or to the top; a body with a `body` replaces what is written on a document. A folder cannot be moved into itself or into a folder under it.",
  });

/** What the path names, removed: a document, or a folder that holds nothing. */
export const deleteContent = apiary
  .DELETE("/content", { query: at }, z.undefined())
  .handle(async (ctx, input) => {
    await ctx.resolve(ContentContract).remove(locationOf(input.query.path));
    return undefined;
  })
  .withStatus(204)
  .withExceptions(BadRequestException, ContentNotFound, FolderNotEmpty)
  .withScopes("content:write")
  .withTags("content")
  .withSpec({
    summary: "Remove a document or an empty folder",
    description:
      "Removes what `path` names: a document, or a folder that holds nothing. A folder that still holds something is a 409.",
  });
