import type {
  ContentQuery,
  ContentRecord,
  ContentResource,
  FolderRecord,
} from "@bbf/schema/types";
import type { AssetsProvider, SiteAsset } from "../types/assets";

import { DATE_OPERATORS, TEXT_OPERATORS } from "@bbf/schema";

import { TIME_ZONE } from "../constants/time";

/** What is built in of the content, at one path: a folder of the assets, or one of them. */
export type BuiltIn =
  | { kind: "folder"; folder: FolderRecord }
  | { kind: "document"; record: ContentRecord };

/** The steps of an asset's path: its folders, and last its own name. */
export const steps = (asset: SiteAsset): string[] => asset.path.split("/");

/** Whether a path is somewhere under another, however deep. */
export const under = (
  path: readonly string[],
  above: readonly string[],
): boolean =>
  path.length > above.length &&
  above.every((step, index) => step === path[index]);

/**
 * Every folder the assets are in, by its path, in an order that does not
 * change while they do not: a folder's place in it, below zero, is its id,
 * as an asset's is among the assets. Neither is a row's, which are all
 * above zero.
 */
const directories = (assets: AssetsProvider): string[][] => {
  const paths = new Set<string>();
  for (const asset of assets.files) {
    const path = steps(asset).slice(0, -1);
    path.forEach((_, index) => paths.add(path.slice(0, index + 1).join("/")));
  }
  return [...paths].sort().map((path) => path.split("/"));
};

const folderId = (assets: AssetsProvider, path: readonly string[]): number =>
  -1 -
  directories(assets).findIndex(
    (directory) => directory.join("/") === path.join("/"),
  );

/**
 * A folder of the assets as the content lists it, at its path, which is
 * its path in the content: the assets stand at the top, among what the
 * admin keeps there.
 */
const toFolder = (
  assets: AssetsProvider,
  path: readonly string[],
): FolderRecord => {
  const inside = assets.files.filter((asset) => under(steps(asset), path));
  const held = new Set(inside.map((asset) => steps(asset)[path.length]));
  return {
    id: folderId(assets, path),
    ...(path.length === 1
      ? {}
      : { parent: folderId(assets, path.slice(0, -1)) }),
    name: path.at(-1)!,
    count: held.size,
    locked: true,
    size: inside.reduce((sum, asset) => sum + asset.size, 0),
    createdAt: assets.at,
    updatedAt: assets.at,
  };
};

/**
 * An asset as the content lists it: a file, named and titled by its own
 * name, read at its path on the site.
 */
const toRecord = (assets: AssetsProvider, asset: SiteAsset): ContentRecord => {
  const path = steps(asset);
  const slug = path.at(-1)!;
  return {
    id: -1 - assets.files.indexOf(asset),
    ...(path.length === 1
      ? {}
      : { folder: folderId(assets, path.slice(0, -1)) }),
    mime: asset.mime,
    slug,
    title: slug,
    size: asset.size,
    url: `/${path.map((step) => encodeURIComponent(step)).join("/")}`,
    locked: true,
    createdAt: assets.at,
    updatedAt: assets.at,
  };
};

/**
 * What a path of the content names among the assets: a folder of them,
 * one of them, or nothing.
 */
export const toBuiltIn = (
  assets: AssetsProvider,
  path: readonly string[],
): BuiltIn | null => {
  const asset = assets.files.find((file) => file.path === path.join("/"));
  if (asset !== undefined) {
    return { kind: "document", record: toRecord(assets, asset) };
  }
  return path.length > 0 &&
    assets.files.some((file) => under(steps(file), path))
    ? { kind: "folder", folder: toFolder(assets, path) }
    : null;
};

/** The day a moment falls on where the church is, as a filter names a day. */
const day = (moment: string): string =>
  new Intl.DateTimeFormat("en-CA", { timeZone: TIME_ZONE }).format(
    new Date(moment),
  );

/**
 * Whether text passes each filter of a text column the query carries,
 * whatever the case. Every column of an asset is filled in, so `present`
 * is all of them and `missing` none.
 */
const passes = (
  query: Record<string, unknown>,
  column: string,
  text: string,
): boolean => {
  const lower = text.toLowerCase();
  const same = (asked: string) =>
    asked === "present" || (asked !== "missing" && lower === asked);
  const tests: Record<keyof typeof TEXT_OPERATORS, (asked: string) => boolean> =
    {
      contains: (asked) => lower.includes(asked),
      "not contains": (asked) => !lower.includes(asked),
      "starts with": (asked) => lower.startsWith(asked),
      "ends with": (asked) => lower.endsWith(asked),
      is: same,
      not: (asked) => !same(asked),
    };
  return Object.entries(tests).every(([operator, test]) => {
    const asked =
      query[
        `${column}${TEXT_OPERATORS[operator as keyof typeof TEXT_OPERATORS]}`
      ];
    return typeof asked !== "string" || test(asked.toLowerCase());
  });
};

/** Whether a day passes each filter of a day column the query carries. */
const falls = (
  query: Record<string, unknown>,
  column: string,
  on: string,
): boolean => {
  const tests: Record<keyof typeof DATE_OPERATORS, (asked: string) => boolean> =
    {
      before: (asked) => on < asked,
      after: (asked) => on > asked,
      on: (asked) => on === asked,
      "on or after": (asked) => on >= asked,
      "on or before": (asked) => on <= asked,
    };
  return Object.entries(tests).every(([operator, test]) => {
    const asked =
      query[
        `${column}${DATE_OPERATORS[operator as keyof typeof DATE_OPERATORS]}`
      ];
    return typeof asked !== "string" || test(asked.slice(0, 10));
  });
};

/**
 * What a folder of the assets holds, as a folder of the content is
 * listed: the folders inside it by name, and its files, which the query
 * searches, filters and sorts as it does a folder's of the database, by
 * title where it names no sort. Of the path of no steps, what of the
 * assets stands at the top.
 */
export const toBuiltInListing = (
  assets: AssetsProvider,
  path: readonly string[],
  query: ContentQuery,
): Pick<Extract<ContentResource, { kind: "folder" }>, "folders" | "files"> => {
  const filters = query as Record<string, unknown>;
  const q = query.q?.trim().toLowerCase() ?? "";
  const names = new Set(
    assets.files
      .map(steps)
      .filter((file) => under(file, path) && file.length > path.length + 1)
      .map((file) => file[path.length]!),
  );
  const folders = [...names]
    .filter((name) => name.toLowerCase().includes(q))
    .sort()
    .map((name) => toFolder(assets, [...path, name]));
  const files = assets.files
    .filter((asset) => {
      const file = steps(asset);
      return under(file, path) && file.length === path.length + 1;
    })
    .map((asset) => toRecord(assets, asset))
    .filter(
      (record) =>
        (record.title.toLowerCase().includes(q) ||
          record.slug.toLowerCase().includes(q)) &&
        passes(filters, "title", record.title) &&
        passes(filters, "slug", record.slug) &&
        passes(filters, "mime", record.mime) &&
        falls(filters, "updatedAt", day(record.updatedAt)),
    );
  return { folders, files: inOrder(files, query) };
};

/** One of two values before the other: a number by how much, text by its letters. */
const compare = (a: unknown, b: unknown): number =>
  typeof a === "number" && typeof b === "number"
    ? a - b
    : String(a).localeCompare(String(b), "en", { sensitivity: "base" });

/**
 * Files in the order a query asks for, by title where it names no sort:
 * the order the assets are listed in, and the one they and the rows of
 * the database are put in together where a folder holds both.
 */
export const inOrder = (
  files: ContentRecord[],
  query: ContentQuery,
): ContentRecord[] => {
  const key = query.sort ?? "title";
  const way = query.direction === "desc" ? -1 : 1;
  return [...files].sort(
    (one, other) =>
      (compare(one[key], other[key]) || one.slug.localeCompare(other.slug)) *
      way,
  );
};

/** What of a folder each column the files sort by sorts the folders by. */
const FOLDER_KEYS = {
  title: "name",
  size: "size",
  createdAt: "createdAt",
  updatedAt: "updatedAt",
} as const;

/**
 * Folders in the order a query asks for, as the database lists them: by
 * what a folder shows under the column sorted by, and by name under one
 * it shows nothing under.
 */
export const foldersInOrder = (
  folders: FolderRecord[],
  query: ContentQuery,
): FolderRecord[] => {
  const key =
    query.sort === undefined
      ? undefined
      : FOLDER_KEYS[query.sort as keyof typeof FOLDER_KEYS];
  const way = key !== undefined && query.direction === "desc" ? -1 : 1;
  return [...folders].sort(
    (one, other) =>
      (compare(one[key ?? "name"], other[key ?? "name"]) ||
        one.name.localeCompare(other.name)) * way,
  );
};
