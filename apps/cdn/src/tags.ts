import { createHash } from "node:crypto";

/**
 * The tag of a path, for the cache that holds what was answered under it:
 * a name of its own, short enough for any path and of nothing a tag may
 * not hold, which a path's own letters might be.
 */
export const tagOf = (path: readonly string[]): string =>
  `path-${createHash("sha256").update(path.join("/")).digest("hex").slice(0, 32)}`;

/**
 * The tags of what a path was answered with: its own, and that of every
 * folder above it. Whatever is written at a path, a file put there or
 * taken away, a folder renamed or moved, is then dropped from the cache
 * by the one tag of where it was written, with all that is under it.
 */
export const tagsOf = (path: readonly string[]): string[] =>
  path.map((_, index) => tagOf(path.slice(0, index + 1)));
