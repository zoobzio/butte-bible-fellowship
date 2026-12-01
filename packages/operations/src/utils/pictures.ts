import type { Log } from "open-apiary";

import type { PictureStore } from "../types/pictures";

import { keys } from "objectively";

import { PICTURE_TYPES } from "../constants/pictures";

/** The extension a picture is kept under, by its kind. */
export const extension = (file: File): string =>
  keys(PICTURE_TYPES).find((name) => PICTURE_TYPES[name] === file.type) ??
  "bin";

/** How a kind of record's picture is read and written. */
export interface Pictured<R> {
  /** The folder of the store its pictures are kept in. */
  folder: string;
  fetch: (id: number) => Promise<R | null>;
  set: (id: number, url: string | null) => Promise<R | null>;
  of: (record: R) => string | undefined;
}

/**
 * A record's picture, written on its own: `replace` keeps the file and
 * points the record at it, `clear` leaves it without one. Either answers
 * with the record, or nothing when no record has the id. The picture a
 * record had is dropped once nothing shows it, as `discard` does for a
 * record that is deleted; one that cannot be dropped is left behind rather
 * than failing the save it follows.
 */
export const pictures = <R>(
  store: PictureStore,
  records: Pictured<R>,
  log: () => Log,
) => {
  const discard = async (url: string | undefined) => {
    if (url === undefined) return;
    try {
      await store.remove(url);
    } catch (error) {
      log().warn("pictures.left", {
        url,
        error: error instanceof Error ? error.message : String(error),
      });
    }
  };

  const replace = async (id: number, file: File): Promise<R | null> => {
    const current = await records.fetch(id);
    if (current === null) return null;
    const url = await store.put(records.folder, id, file);
    let record: R | null;
    try {
      record = await records.set(id, url);
    } catch (error) {
      await discard(url);
      throw error;
    }
    await discard(record === null ? url : records.of(current));
    return record;
  };

  const clear = async (id: number): Promise<R | null> => {
    const current = await records.fetch(id);
    if (current === null) return null;
    const record = await records.set(id, null);
    if (record !== null) await discard(records.of(current));
    return record;
  };

  return { replace, clear, discard };
};
