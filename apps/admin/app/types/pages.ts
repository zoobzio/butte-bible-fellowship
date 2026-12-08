import type { ExplorerOptions } from "#imports";

/**
 * An explorer as the app configures it: the descriptors alone. The fetch
 * and the actions are wired where the explorer is created.
 */
export type ExplorerConfig<T> = Omit<
  ExplorerOptions<T>,
  "fetch" | "refresh" | "actions" | "folderActions" | "bulkActions"
>;

export type ExplorerFetch<T> = ExplorerOptions<T>["fetch"];

export type ExplorerFetchParams = Parameters<ExplorerFetch<unknown>>[0];

export type ExplorerRefresh<T> = NonNullable<ExplorerOptions<T>["refresh"]>;

export type ExplorerFetchResult<T> = Awaited<ReturnType<ExplorerFetch<T>>>;

export type ExplorerFolder<T = unknown> =
  ExplorerFetchResult<T>["folders"][number];
