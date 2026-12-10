import type {
  ContentArticle,
  ContentBody,
  ContentEntry,
  ContentLocation,
  ContentQuery,
  ContentRecord,
  ContentRecords,
  ContentResource,
  FileBody,
  FolderBody,
  FolderRecord,
  FolderRecords,
} from "@bbf/schema/types";

import type { CONTENT_REFUSALS, FOLDER_REFUSALS } from "../constants/folders";

/**
 * What a write of a page comes to when it is not the page written: `taken`,
 * its slug is another page's, or a folder's beside it; `gone`, the folder
 * it was to be filed in is not there.
 */
export type ContentRefusal =
  (typeof CONTENT_REFUSALS)[keyof typeof CONTENT_REFUSALS];

/**
 * What a write of a folder comes to when it is not the folder written:
 * `missing`, no folder has the id; `refused`, the folder is there and the
 * write would break the folders' order, a folder moved under itself or one
 * removed with something still in it.
 */
export type FolderRefusal = "missing" | "refused";

/**
 * What the database refuses a write of a folder over: `taken`, a folder or
 * a page beside it already has the name; `gone`, the folder it was to be
 * inside is not there.
 */
export type FolderConflict =
  (typeof FOLDER_REFUSALS)[keyof typeof FOLDER_REFUSALS];

/** What of a folder's listing its folders are searched and sorted by. */
export type FoldersQuery = Pick<ContentQuery, "q" | "sort" | "direction">;

/**
 * What a path of the content names: a folder, by its id, the top having
 * none, or a document, by its, with the media type that says what kind of
 * document it is, an article or a file. One that is built in is `locked`,
 * and is neither written, moved nor removed: one of the site's own assets
 * that no row stands over, or a folder of them. With no row of its own,
 * its id is below zero; a folder of the assets that something is filed in
 * has one, and its id.
 */
export type Located =
  | { kind: "folder"; id?: number; locked?: true }
  | { kind: "document"; id: number; mime: string; locked?: true };

/**
 * The pages of the content, each by its id. What a write is refused over
 * comes back as the word for it, and a page that is not there as null: the
 * content's paths, which the API speaks, turn each into its error.
 */
export interface DocumentsProvider {
  /**
   * The pages filed in one folder, or at the top when none is named, which
   * the query's search leaves: the folder alone is searched, and none
   * inside it.
   */
  list(
    folder: number | undefined,
    query: ContentQuery,
  ): Promise<ContentRecords>;

  fetch(id: number): Promise<ContentRecord | null>;

  /**
   * A new page, in the folder named, or at the top: refused when its slug
   * is taken, or that folder is gone.
   */
  create(
    body: ContentBody,
    folder?: number,
  ): Promise<ContentRecord | ContentRefusal | null>;

  /**
   * A file, kept as a new document in the folder named, or at the top: the
   * file as it was uploaded, which names it, and the URL the store reads
   * it at. Refused when its name is taken there, or that folder is gone.
   */
  store(
    file: File,
    url: string,
    folder?: number,
  ): Promise<ContentRecord | ContentRefusal | null>;

  /** A page's metadata, replaced: refused when the slug it takes is taken. */
  update(
    id: number,
    body: ContentBody,
  ): Promise<ContentRecord | ContentRefusal | null>;

  /**
   * What is written on a page, on its own: the tree, or none when the body
   * leaves it out. Its metadata stays as it is.
   */
  setBody(id: number, article: ContentArticle): Promise<ContentRecord | null>;

  /**
   * Where a page is filed, on its own: the folder, or the top when none is
   * named. Nothing else of the page changes. It is refused when that
   * folder is gone, or holds a folder of the page's name.
   */
  setFolder(
    id: number,
    folder?: number,
  ): Promise<ContentRecord | ContentRefusal | null>;

  remove(id: number): Promise<boolean>;
}

/** The folders of the content, each by its id. */
export interface FoldersProvider {
  /**
   * The folders inside one, or at the top when none is named: all of them,
   * or the ones the text searched for names, a folder having its name
   * alone to be found by. They follow the sort of the pages they are
   * listed over where a folder has something to be sorted by under its
   * column, ascending unless told otherwise, and are by name otherwise.
   */
  list(
    parent: number | undefined,
    query?: FoldersQuery,
  ): Promise<FolderRecords>;

  fetch(id: number): Promise<FolderRecord | null>;

  /** A new folder, inside the one named, or at the top. */
  create(
    body: FolderBody,
    parent?: number,
  ): Promise<FolderRecord | FolderConflict | null>;

  /** A folder renamed, where it stands. */
  update(
    id: number,
    body: FolderBody,
  ): Promise<FolderRecord | FolderConflict | null>;

  /**
   * Where a folder is, on its own: inside the folder named, or at the top
   * when none is. A folder is never moved into itself, nor under a folder
   * of its own: that is refused.
   */
  setParent(
    id: number,
    parent?: number,
  ): Promise<FolderRecord | FolderRefusal | FolderConflict>;

  /**
   * Removes a folder that holds nothing. One with a folder or a page still
   * in it is refused, and what it holds stays where it is.
   */
  remove(id: number): Promise<true | FolderRefusal>;
}

/**
 * The content as its paths name it: the names of the folders from the top
 * down, and last, for a document, its slug. A path is what the admin's
 * address and the API name a folder or a document by; each is found by it,
 * and read or written by its id from there. What the content refuses is
 * the error the admin shows.
 */
export interface ContentProvider {
  /**
   * What a path names. A folder and a document beside one another never
   * share a name, so a path names one thing or nothing.
   */
  locate(path: ContentLocation): Promise<Located | null>;

  /**
   * What the path names: a document, or a folder with what it holds, which
   * the query searches and sorts. A folder comes with the mark the content
   * stands at as its `since`; asked with that mark again, and nothing of
   * the content added, changed or removed since, nothing: what the asker
   * holds still stands, and is not read again.
   *
   * @throws ContentNotFound when the path names nothing.
   */
  read(
    path: ContentLocation,
    query: ContentQuery,
  ): Promise<ContentResource | null>;

  /**
   * A new document or a new folder, made in the folder the path names.
   *
   * @throws ContentNotFound when the path names no folder.
   * @throws NameTaken when the name is in use beside it.
   * @throws FolderGone when the folder went as it was written to.
   */
  create(
    path: ContentLocation,
    entry: ContentEntry,
  ): Promise<ContentRecord | FolderRecord>;

  /**
   * A file, uploaded to the folder the path names: kept in the store, and
   * a new document made of it there, named by the file's own name, which
   * is its title too, of its media type and its size. A file the content then refuses
   * is dropped from the store again.
   *
   * @throws ContentNotFound when the path names no folder.
   * @throws NameTaken when the file's name is in use beside it. An asset's
   *   own name is not: the file stands over the asset, which shows again
   *   once the file is removed.
   * @throws FolderGone when the folder went as it was written to.
   */
  upload(path: ContentLocation, file: File): Promise<ContentRecord>;

  /**
   * What the path names, written anew where it stands: a document's
   * metadata, or a folder's name. Either may change the last step of its
   * own path: an article's to another slug, a file's to any name that is
   * one step of a path, which is then its title too. The top is neither, and is not written.
   *
   * @throws ContentNotFound when the path names nothing, or the top.
   * @throws BadRequestException when the body is not one of what it names.
   * @throws ContentLocked when what it names is built in.
   * @throws NameTaken when the name is in use beside it.
   */
  update(
    path: ContentLocation,
    body: ContentBody | FileBody | FolderBody,
  ): Promise<ContentRecord | FolderRecord>;

  /**
   * What a path names, moved into the folder another names, or to the top.
   *
   * @throws ContentNotFound when the first names nothing, or the top.
   * @throws FolderGone when the second names no folder.
   * @throws NameTaken when the name is in use there.
   * @throws ContentLocked when what it names is built in.
   * @throws MoveRefused when a folder would be moved under itself.
   */
  move(
    path: ContentLocation,
    parent: ContentLocation,
  ): Promise<ContentRecord | FolderRecord>;

  /**
   * What is written on the article a path names, on its own.
   *
   * @throws ContentNotFound when the path names nothing.
   * @throws NotADocument when it names a folder.
   * @throws ContentLocked when what it names is built in.
   * @throws NotAnArticle when it names a file.
   */
  write(path: ContentLocation, article: ContentArticle): Promise<ContentRecord>;

  /**
   * Removes what a path names: a document, or a folder that holds nothing.
   * A file removed is dropped from the store it was kept in.
   *
   * @throws ContentNotFound when the path names nothing, or the top.
   * @throws ContentLocked when what it names is built in.
   * @throws FolderNotEmpty for a folder with something still in it.
   */
  remove(path: ContentLocation): Promise<void>;
}
