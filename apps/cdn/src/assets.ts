import { readFile } from "node:fs/promises";
import { join } from "node:path";

/** One of the site's own assets, as `@bbf/assets` lists it. */
export interface Asset {
  /** Where it is under the assets, which is its path: `images/church.jpg`. */
  path: string;
  /** How much it holds, in bytes. */
  size: number;
  /** Its media type. */
  mime: string;
}

/** The list `@bbf/assets` builds of its files, and when it was made. */
export interface AssetList {
  at: string;
  files: readonly Asset[];
}

/** The site's own assets, as the CDN serves them where the content has no file. */
export interface Assets {
  /** When the list was made: when each asset was last changed, as far as is known. */
  at: string;
  /** The asset at a path, by its steps, or nothing where none is listed there. */
  find(path: readonly string[]): Asset | undefined;
  /** What an asset holds. */
  read(asset: Asset): Promise<Uint8Array<ArrayBuffer>>;
}

/**
 * The assets of a directory, by the list made of them. An asset is found
 * in the list and never on the disk, so a path names a file of the
 * directory only where the list has it: nothing a request writes is read
 * as a path of this machine.
 *
 * @param directory - Where the assets are, each at its path.
 * @param list - The list `@bbf/assets` built of them.
 */
export const makeAssets = (directory: string, list: AssetList): Assets => {
  const listed = new Map(list.files.map((asset) => [asset.path, asset]));
  return {
    at: list.at,
    find: (path) => listed.get(path.join("/")),
    read: async (asset) =>
      new Uint8Array(await readFile(join(directory, ...asset.path.split("/")))),
  };
};
