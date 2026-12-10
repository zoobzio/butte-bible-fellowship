import type {
  ContentArticle,
  ContentBody,
  ContentEntry,
  ContentLocation,
  ContentQuery,
  ContentRecord,
  FileBody,
  FolderBody,
  FolderRecord,
} from "@bbf/schema/types";
import type { Resolver } from "open-apiary";
import type { AssetsProvider, SiteAsset } from "../types/assets";
import type { ChangesProvider } from "../types/changes";
import type { FileStore } from "../types/files";
import type {
  ContentProvider,
  DocumentsProvider,
  FoldersProvider,
  Located,
} from "../types/content";
import type { AdminDatabase } from "../types/database";

import { ARTICLE_MIME, slug as articleSlug } from "@bbf/schema";
import { toFileName } from "@bbf/utils";
import { BadRequestException, Provider } from "open-apiary";

import {
  ChangesContract,
  ContentContract,
  DocumentsContract,
  FoldersContract,
} from "../contracts/admin";
import { AssetsContract } from "../contracts/assets";
import { ConnectionContract } from "../contracts/connection";
import { FilesContract } from "../contracts/files";
import {
  ContentLocked,
  ContentNotFound,
  FolderGone,
  FolderNotEmpty,
  MoveRefused,
  NameTaken,
  NotADocument,
  NotAnArticle,
} from "../exceptions/content";
import {
  foldersInOrder,
  inOrder,
  steps,
  toBuiltIn,
  toBuiltInListing,
  under,
} from "../utils/assets";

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

/** What a write is told when what it names is built in. */
const locked = () =>
  new ContentLocked(
    "This is part of the site itself and can’t be changed here",
  );

/**
 * The content as its paths name it, over its documents and its folders,
 * and the store its files are kept in. Each
 * method does to what the path names what it says, and answers what the
 * content refuses with the error the admin shows.
 *
 * Under the database's rows are the site's own assets, as the build listed
 * them, each folder and file of theirs where it is on the site. A row
 * stands over the asset of its path: a file uploaded to where an asset is
 * is shown in its place, and removed, leaves the asset showing again. An
 * asset no row stands over is built in, read as the rest is and never
 * written, and so is a folder of theirs, which is added to as any folder
 * is and neither renamed, moved nor removed.
 */
export default class PathContent extends Provider implements ContentProvider {
  static readonly contract = ContentContract;

  private readonly db: AdminDatabase["admin"];
  private readonly changes: ChangesProvider;
  private readonly documents: DocumentsProvider;
  private readonly folders: FoldersProvider;
  private readonly files: FileStore;
  private readonly assets: AssetsProvider;

  constructor(ctx: Resolver) {
    super(ctx);
    this.db = ctx.resolve(ConnectionContract).admin.admin;
    this.changes = ctx.resolve(ChangesContract);
    this.documents = ctx.resolve(DocumentsContract);
    this.folders = ctx.resolve(FoldersContract);
    this.files = ctx.resolve(FilesContract);
    this.assets = ctx.resolve(AssetsContract);
  }

  /**
   * What of the assets a name in the folder at `path` is: a folder of
   * theirs, one of them, or nothing.
   */
  private builtIn(path: ContentLocation, name: string | undefined) {
    const found =
      name === undefined ? null : toBuiltIn(this.assets, [...path, name]);
    return found?.kind;
  }

  /**
   * The id of the row of the folder a path names, as it was located. A
   * folder of the assets has none until something is filed in it: it is
   * made then, with each above it that has none, under their own names.
   */
  private async row(path: ContentLocation, at: Located) {
    if (at.id === undefined || at.id >= 0) return at.id;
    const walk = () => this.db.folders.walk({ path: JSON.stringify(path) });
    let found = await walk();
    for (const name of path.slice(found.length)) {
      const made = await this.folders.create({ name }, found.at(-1)?.id);
      // Another made it first: the walk finds theirs.
      if (made === null || typeof made === "string") break;
      found.push({ depth: found.length + 1, id: made.id });
    }
    if (found.length < path.length) found = await walk();
    if (found.length < path.length) throw gone();
    return found.at(-1)?.id;
  }

  /**
   * The assets under the folder at `path`, whose row is `id`, that no row
   * stands over, however deep, with the names of the folders the database
   * holds there. A folder of the database is looked into where the assets
   * have one of its name, and no further.
   */
  private async showing(
    path: ContentLocation,
    id: number | undefined,
  ): Promise<{ assets: SiteAsset[]; names: Set<string> }> {
    const inside = this.assets.files.filter((asset) =>
      under(steps(asset), path),
    );
    if (inside.length === 0) return { assets: [], names: new Set() };
    const [folders, files] = await Promise.all([
      this.folders.list(id),
      this.documents.list(id, {}),
    ]);
    const rows = new Map(folders.map((folder) => [folder.name, folder.id]));
    const taken = new Set([...rows.keys(), ...files.map((file) => file.slug)]);
    const assets = inside.filter(
      (asset) => !taken.has(steps(asset)[path.length]!),
    );
    for (const [name, row] of rows) {
      if (this.builtIn(path, name) === "folder") {
        assets.push(...(await this.showing([...path, name], row)).assets);
      }
    }
    return { assets, names: new Set(rows.keys()) };
  }

  /**
   * A folder of the database that the assets have too, as one folder: it
   * is built in, and holds what is filed in it with what of the assets
   * under it no row stands over.
   */
  private async merged(
    path: ContentLocation,
    record: FolderRecord,
    held?: { assets: SiteAsset[]; names: Set<string> },
  ): Promise<FolderRecord> {
    const { assets, names } = held ?? (await this.showing(path, record.id));
    const more = new Set(
      assets
        .map((asset) => steps(asset)[path.length]!)
        .filter((name) => !names.has(name)),
    );
    return {
      ...record,
      locked: true,
      count: record.count + more.size,
      size: record.size + assets.reduce((sum, asset) => sum + asset.size, 0),
    };
  }

  /**
   * A file dropped from the store, once no document shows it. One that
   * cannot be dropped is left behind rather than failing what it follows.
   */
  private async discard(url: string | undefined) {
    if (url === undefined) return;
    try {
      await this.files.remove(url);
    } catch (error) {
      this.log.warn("files.left", {
        url,
        error: error instanceof Error ? error.message : String(error),
      });
    }
  }

  // The folders are walked from the top, a step to a name: every name a
  // folder's, and it is that folder; every name but the last, and it is
  // the document of that slug filed in the folder they come to. Where no
  // row is named, the asset of that path is, or the folder of them.
  async locate(path: ContentLocation): Promise<Located | null> {
    if (path.length === 0) return { kind: "folder" };
    const built = toBuiltIn(this.assets, path);
    const walked = await this.db.folders.walk({ path: JSON.stringify(path) });
    const last = walked.at(-1)?.id;
    if (walked.length === path.length) {
      return {
        kind: "folder",
        id: last,
        ...(built?.kind === "folder" ? { locked: true as const } : {}),
      };
    }
    const slug = path.at(-1);
    if (walked.length === path.length - 1 && slug !== undefined) {
      const found = await this.db.content.locate.first({
        folder_id: last ?? null,
        slug,
      });
      if (found !== null) {
        return { kind: "document", id: found.id, mime: found.mime };
      }
    }
    if (built === null) return null;
    return built.kind === "folder"
      ? { kind: "folder", id: built.folder.id, locked: true }
      : {
          kind: "document",
          id: built.record.id,
          mime: built.record.mime,
          locked: true,
        };
  }

  async read(path: ContentLocation, query: ContentQuery) {
    const since = await this.changes.mark("content");
    if (query.since === since) return null;
    const at = await this.locate(path);
    if (at === null) throw nowhere();
    // With no row of its own, it is read from the assets alone.
    if (at.id !== undefined && at.id < 0) {
      const found = toBuiltIn(this.assets, path);
      if (found === null) throw nowhere();
      return found.kind === "document"
        ? found
        : {
            kind: "folder" as const,
            folder: found.folder,
            ...toBuiltInListing(this.assets, path, query),
            since,
          };
    }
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
    // The assets of this folder that no row stands over are listed among
    // the rows, where the search leaves them, and a folder both have is
    // listed once, as the two together.
    const held = await this.showing(path, at.id);
    const { assets, names } = held;
    const shown = new Set(assets.map((asset) => steps(asset)[path.length]!));
    const builtIn = toBuiltInListing(this.assets, path, query);
    const bare = {
      folders: builtIn.folders.filter(
        (one) => shown.has(one.name) && !names.has(one.name),
      ),
      files: builtIn.files.filter((one) => shown.has(one.slug)),
    };
    const rows = await Promise.all(
      inside.map((row) =>
        this.builtIn(path, row.name) === "folder"
          ? this.merged([...path, row.name], row)
          : row,
      ),
    );
    const mixed = bare.folders.length > 0 || bare.files.length > 0;
    return {
      kind: "folder" as const,
      folder:
        folder !== undefined && at.locked
          ? await this.merged(path, folder, held)
          : folder,
      folders: mixed ? foldersInOrder([...bare.folders, ...rows], query) : rows,
      files: mixed ? inOrder([...bare.files, ...files], query) : files,
      since,
    };
  }

  async create(path: ContentLocation, entry: ContentEntry) {
    const at = await this.locate(path);
    if (at?.kind !== "folder") throw new ContentNotFound("Folder not found");
    // Neither a folder nor an article is made where an asset is.
    if (
      this.builtIn(path, entry.kind === "folder" ? entry.name : entry.slug) !==
      undefined
    ) {
      throw taken("here");
    }
    const folder = await this.row(path, at);
    let record;
    if (entry.kind === "folder") {
      record = await this.folders.create({ name: entry.name }, folder);
    } else {
      const { kind: _kind, ...body } = entry;
      record = await this.documents.create(body, folder);
    }
    if (record === "taken") throw taken("here");
    if (record === "gone") throw gone();
    if (record === null) throw new Error("Could not save");
    return record;
  }

  // The name is asked after before the file is put anywhere, so that one
  // the content would refuse costs the store nothing; the database has
  // the last word all the same, and a file it refuses is dropped again.
  // An asset's name is not taken: a file uploaded to it stands over it.
  async upload(path: ContentLocation, file: File) {
    const at = await this.locate(path);
    if (at?.kind !== "folder") throw new ContentNotFound("Folder not found");
    const name = toFileName(file.name);
    const there = await this.locate([...path, name]);
    if (there !== null && !(there.kind === "document" && there.locked)) {
      throw taken("here");
    }
    const folder = await this.row(path, at);
    const url = await this.files.put(name, file);
    let record;
    try {
      record = await this.documents.store(file, url, folder);
    } catch (error) {
      await this.discard(url);
      throw error;
    }
    if (record === null || record === "taken" || record === "gone") {
      await this.discard(url);
      if (record === "taken") throw taken("here");
      if (record === "gone") throw gone();
      throw new Error("Could not save");
    }
    return record;
  }

  async update(
    path: ContentLocation,
    body: ContentBody | FileBody | FolderBody,
  ) {
    const at = await this.locate(path);
    if (at === null || at.id === undefined) throw nowhere();
    if (at.locked) throw locked();
    // A folder takes no name of the assets', and a document none of a
    // folder of theirs: one renamed to an asset's own stands over it.
    const named = this.builtIn(
      path.slice(0, -1),
      "name" in body ? body.name : body.slug,
    );
    if (named !== undefined && (at.kind === "folder" || named === "folder")) {
      throw taken("here");
    }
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
      // A file goes by any name that is a step of a path, and by nothing
      // else: its name is its title. An article is served at its slug,
      // which is words joined by hyphens, under a title of its own.
      if (at.mime !== ARTICLE_MIME) {
        record = await this.documents.update(at.id, {
          ...body,
          title: body.slug,
        });
      } else if (!articleSlug.safeParse(body.slug).success) {
        throw new BadRequestException(
          "An article’s slug is lowercase words joined by hyphens",
        );
      } else if (!("title" in body)) {
        throw new BadRequestException("An article is written with its title");
      } else {
        record = await this.documents.update(at.id, body);
      }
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
    if (at.locked) throw locked();
    if (into?.kind !== "folder") throw gone();
    const named = this.builtIn(parent, path.at(-1));
    if (named !== undefined && (at.kind === "folder" || named === "folder")) {
      throw taken("there");
    }
    const folder = await this.row(parent, into);
    const record =
      at.kind === "folder"
        ? await this.folders.setParent(at.id, folder)
        : ((await this.documents.setFolder(at.id, folder)) ?? "missing");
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
    if (at.locked) throw locked();
    if (at.mime !== ARTICLE_MIME) {
      throw new NotAnArticle("Nothing is written on a file");
    }
    const record = await this.documents.setBody(at.id, article);
    if (record === null) throw nowhere();
    return record;
  }

  async remove(path: ContentLocation) {
    const at = await this.locate(path);
    if (at === null || at.id === undefined) throw nowhere();
    if (at.locked) throw locked();
    if (at.kind === "folder") {
      const removed = await this.folders.remove(at.id);
      if (removed === "missing") throw nowhere();
      if (removed === "refused") {
        throw new FolderNotEmpty("The folder is not empty");
      }
      return;
    }
    // A file's row says where it is kept, so it is read before it goes.
    const record = await this.documents.fetch(at.id);
    if (!(await this.documents.remove(at.id))) throw nowhere();
    await this.discard(record?.url);
  }
}
