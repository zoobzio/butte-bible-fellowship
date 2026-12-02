import type {
  ContentArticle,
  ContentBody,
  ContentEntry,
  ContentLocation,
  ContentQuery,
  ContentRecord,
  FolderBody,
  FolderRecord,
} from "@bbf/schema/types";
import type { Resolver } from "open-apiary";
import type { ChangesProvider } from "../types/changes";
import type {
  ContentProvider,
  DocumentsProvider,
  FoldersProvider,
  Located,
} from "../types/content";
import type { AdminDatabase } from "../types/database";

import { BadRequestException, Provider } from "open-apiary";

import {
  ChangesContract,
  ContentContract,
  DocumentsContract,
  FoldersContract,
} from "../contracts/admin";
import { ConnectionContract } from "../contracts/connection";
import {
  ContentNotFound,
  FolderGone,
  FolderNotEmpty,
  MoveRefused,
  NameTaken,
  NotADocument,
} from "../exceptions/content";

/** What a request is told when its path names nothing. */
const nowhere = () => new ContentNotFound("Folder or document not found");

/** What a write is told when what it names is already something's name. */
const taken = (where: "here" | "there") =>
  new NameTaken(
    where === "here"
      ? "That name is already in use"
      : "That name is already in use in the destination folder",
  );

const gone = () => new FolderGone("The folder no longer exists");

/**
 * The content as its paths name it, over its pages and its folders. Each
 * method does to what the path names what it says, and answers what the
 * content refuses with the error the admin shows.
 */
export default class PathContent extends Provider implements ContentProvider {
  static readonly contract = ContentContract;

  private readonly db: AdminDatabase["admin"];
  private readonly changes: ChangesProvider;
  private readonly documents: DocumentsProvider;
  private readonly folders: FoldersProvider;

  constructor(ctx: Resolver) {
    super(ctx);
    this.db = ctx.resolve(ConnectionContract).admin.admin;
    this.changes = ctx.resolve(ChangesContract);
    this.documents = ctx.resolve(DocumentsContract);
    this.folders = ctx.resolve(FoldersContract);
  }

  // The folders are walked from the top, a step to a name: every name a
  // folder's, and it is that folder; every name but the last, and it is
  // the document of that slug filed in the folder they come to.
  async locate(path: ContentLocation): Promise<Located | null> {
    if (path.length === 0) return { kind: "folder" };
    const steps = await this.db.folders.walk({ path: JSON.stringify(path) });
    const last = steps.at(-1)?.id;
    if (steps.length === path.length) return { kind: "folder", id: last };
    const slug = path.at(-1);
    if (steps.length < path.length - 1 || slug === undefined) return null;
    const found = await this.db.content.locate.first({
      folder_id: last ?? null,
      slug,
    });
    return found === null ? null : { kind: "document", id: found.id };
  }

  async read(path: ContentLocation, query: ContentQuery) {
    const since = await this.changes.mark("content");
    if (query.since === since) return null;
    const at = await this.locate(path);
    if (at === null) throw nowhere();
    if (at.kind === "document") {
      const record = await this.documents.fetch(at.id);
      if (record === null) throw nowhere();
      return { kind: "document" as const, record };
    }
    const [folder, inside, files] = await Promise.all([
      at.id === undefined ? undefined : this.folders.fetch(at.id),
      this.folders.list(at.id, query),
      this.documents.list(at.id, query),
    ]);
    if (folder === null) throw nowhere();
    return { kind: "folder" as const, folder, folders: inside, files, since };
  }

  async create(path: ContentLocation, entry: ContentEntry) {
    const at = await this.locate(path);
    if (at?.kind !== "folder") throw new ContentNotFound("Folder not found");
    let record;
    if (entry.kind === "folder") {
      record = await this.folders.create({ name: entry.name }, at.id);
    } else {
      const { kind: _kind, ...body } = entry;
      record = await this.documents.create(body, at.id);
    }
    if (record === "taken") throw taken("here");
    if (record === "gone") throw gone();
    if (record === null) throw new Error("Could not save");
    return record;
  }

  async update(path: ContentLocation, body: ContentBody | FolderBody) {
    const at = await this.locate(path);
    if (at === null || at.id === undefined) throw nowhere();
    let record: ContentRecord | FolderRecord | "taken" | "gone" | null;
    if (at.kind === "folder") {
      if (!("name" in body)) {
        throw new BadRequestException("A folder is written by its name");
      }
      record = await this.folders.update(at.id, body);
    } else {
      if ("name" in body) {
        throw new BadRequestException("A document is written by its metadata");
      }
      record = await this.documents.update(at.id, body);
    }
    if (record === "taken") throw taken("here");
    if (record === null || record === "gone") throw nowhere();
    return record;
  }

  async move(path: ContentLocation, parent: ContentLocation) {
    const [at, into] = await Promise.all([
      this.locate(path),
      this.locate(parent),
    ]);
    if (at === null || at.id === undefined) throw nowhere();
    if (into?.kind !== "folder") throw gone();
    const record =
      at.kind === "folder"
        ? await this.folders.setParent(at.id, into.id)
        : ((await this.documents.setFolder(at.id, into.id)) ?? "missing");
    if (record === "missing") throw nowhere();
    if (record === "taken") throw taken("there");
    if (record === "gone") throw gone();
    if (record === "refused") {
      throw new MoveRefused(
        "A folder cannot be moved into itself or a folder inside it",
      );
    }
    return record;
  }

  async write(path: ContentLocation, article: ContentArticle) {
    const at = await this.locate(path);
    if (at === null) throw nowhere();
    if (at.kind === "folder") {
      throw new NotADocument("Nothing is written on a folder");
    }
    const record = await this.documents.setBody(at.id, article);
    if (record === null) throw nowhere();
    return record;
  }

  async remove(path: ContentLocation) {
    const at = await this.locate(path);
    if (at === null || at.id === undefined) throw nowhere();
    const removed =
      at.kind === "folder"
        ? await this.folders.remove(at.id)
        : (await this.documents.remove(at.id))
          ? true
          : "missing";
    if (removed === "missing") throw nowhere();
    if (removed === "refused") {
      throw new FolderNotEmpty("The folder is not empty");
    }
  }
}
