import type { FileStore } from "@bbf/operations/types";
import type { EventHandler } from "h3";

import { randomUUID } from "node:crypto";
import { mkdir, readFile, rm, writeFile } from "node:fs/promises";
import { join } from "node:path";

import { FILE_MIME, mime } from "@bbf/schema";
import {
  createError,
  defineEventHandler,
  getRouterParam,
  setResponseHeaders,
} from "h3";

/**
 * Where the content's files kept on this machine are read from: under the
 * path the API mounts at, as the pictures are, so an app that sends its
 * `/api` on here serves them under its own origin.
 */
export const FILES_ROUTE = "/api/files";

/** What a file is kept under on this machine: a key of the store's own. */
const KEY = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/;

/**
 * The media types a browser is let show in place: what cannot carry a
 * script of its own. Anything else is handed over as a download, since a
 * file read here is read under the origin of the admin.
 */
const SHOWN =
  /^(?:image\/(?:png|jpeg|gif|webp|avif)|audio\/.+|video\/.+|application\/pdf|text\/plain)$/;

/** The media type a file is kept as: its own, or that of no kind at all. */
const typeOf = (file: File): string => {
  const written = file.type.split(";")[0]!.trim().toLowerCase();
  return mime.safeParse(written).success ? written : FILE_MIME;
};

/**
 * A directory of this machine, as development keeps the content's files
 * when there is no Blob store to write to: read back from this server, at
 * `/api/files`, under the origin given. Each file has a directory of its
 * own, named by a key the store makes, which holds the file and its media
 * type. The name it was uploaded with is the end of its address and no
 * part of where it is kept, so nothing whoever uploads writes names a
 * file of this machine.
 *
 * @param directory - Where the files are kept.
 * @param origin - The origin the files are read at.
 */
export const makeLocalFiles = (directory: string, origin: string) => {
  const base = `${origin}${FILES_ROUTE}/`;

  /** The store, as a class the API takes under its contract. */
  class LocalFiles implements FileStore {
    async put(name: string, file: File) {
      const key = randomUUID();
      const kept = join(directory, key);
      await mkdir(kept, { recursive: true });
      await writeFile(
        join(kept, "file"),
        new Uint8Array(await file.arrayBuffer()),
      );
      await writeFile(join(kept, "type"), typeOf(file));
      return `${base}${key}/${encodeURIComponent(name)}`;
    }

    async remove(url: string) {
      const key = url.startsWith(base)
        ? url.slice(base.length).split("/")[0]!
        : "";
      if (KEY.test(key)) {
        await rm(join(directory, key), { recursive: true, force: true });
      }
    }
  }

  /** A file of the store, read back by its key. */
  const handler: EventHandler = defineEventHandler(async (event) => {
    const key = getRouterParam(event, "key") ?? "";
    const kept = join(directory, key);
    const [file, type] = KEY.test(key)
      ? await Promise.all([
          readFile(join(kept, "file")),
          readFile(join(kept, "type"), "utf8"),
        ]).catch(() => [null, null] as const)
      : ([null, null] as const);
    if (file === null) {
      throw createError({ statusCode: 404, message: "File not found" });
    }
    setResponseHeaders(event, {
      "content-type": type,
      "content-disposition": SHOWN.test(type) ? "inline" : "attachment",
      "x-content-type-options": "nosniff",
    });
    return file;
  });

  return { LocalFiles, handler };
};
