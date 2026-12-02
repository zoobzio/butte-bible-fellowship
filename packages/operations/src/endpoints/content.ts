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
  .withSpec({ summary: "Read a folder or a document" });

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
  .withSpec({ summary: "Make a document or a folder" });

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
  .withSpec({ summary: "Write a document's metadata or a folder's name" });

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
  .withSpec({ summary: "Move a document or a folder, or write a document" });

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
  .withSpec({ summary: "Remove a document or an empty folder" });
