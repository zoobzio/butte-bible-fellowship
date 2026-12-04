import type { PictureStore } from "@bbf/operations/types";
import type { EventHandler } from "h3";

import { randomUUID } from "node:crypto";
import { mkdir, readFile, rm, writeFile } from "node:fs/promises";
import { join } from "node:path";

import {
  createError,
  defineEventHandler,
  getRouterParam,
  setResponseHeader,
} from "h3";

/**
 * Where the pictures kept on this machine are read from: under the path
 * the API mounts at, so an app that sends its `/api` on here serves them
 * under its own origin with nothing more to send on.
 */
export const PICTURES_ROUTE = "/api/avatars";

/**
 * The kind of image each extension a picture is kept under names: the
 * kinds the schemas of the uploads take, and no other.
 */
const TYPES: Record<string, string> = {
  jpg: "image/jpeg",
  png: "image/png",
  webp: "image/webp",
};

/** A picture's name on this machine: a stem and its extension. */
const NAME = /^[\w-]+\.(\w+)$/;

/** The extension a picture is kept under, by its kind. */
const extension = (file: File): string =>
  Object.keys(TYPES).find((name) => TYPES[name] === file.type) ?? "bin";

/**
 * A directory of this machine, as development keeps the pictures when
 * there is no Blob store to write to: read back from this server, at
 * `/api/avatars`, under the origin given. A person's photo is named by their
 * id, and another kind of record's by its folder first.
 *
 * @param directory - Where the files are kept.
 * @param origin - The origin the pictures are read at.
 */
export const makeLocalPictures = (directory: string, origin: string) => {
  const base = `${origin}${PICTURES_ROUTE}/`;

  /** The store, as a class the API takes under its contract. */
  class LocalPictures implements PictureStore {
    async put(folder: string, id: number, file: File) {
      const stem = folder === "staff" ? "" : `${folder}-`;
      const name = `${stem}${id}-${randomUUID()}.${extension(file)}`;
      await mkdir(directory, { recursive: true });
      await writeFile(
        join(directory, name),
        new Uint8Array(await file.arrayBuffer()),
      );
      return `${base}${name}`;
    }

    async remove(url: string) {
      const name = url.startsWith(base) ? url.slice(base.length) : "";
      if (NAME.test(name)) {
        await rm(join(directory, name), { force: true });
      }
    }
  }

  /** A picture of the store, read back by its name. */
  const handler: EventHandler = defineEventHandler(async (event) => {
    const name = getRouterParam(event, "name") ?? "";
    const type = TYPES[NAME.exec(name)?.[1] ?? ""];
    const file =
      type === undefined
        ? null
        : await readFile(join(directory, name)).catch(() => null);
    if (file === null) {
      throw createError({ statusCode: 404, message: "Photo not found" });
    }
    setResponseHeader(event, "content-type", type!);
    return file;
  });

  return { LocalPictures, handler };
};
