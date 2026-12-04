import type { Root } from "hast";

import { vi } from "vitest";
import { makePress, type Stub } from "@bbf/nuxt/testing/press";

export * from "@bbf/nuxt/testing/imports";

/** A plugin as it is defined: what the app would run. */
export const defineNuxtPlugin = <T>(plugin: T) => plugin;

export const useRuntimeConfig = () => ({
  public: { youtube: { channel: "UCtest" } },
});

const router = {
  back: vi.fn(),
  push: vi.fn(),
  options: { history: { state: { back: null as string | null } } },
};

export const setRouteBack = (path: string | null) => {
  router.options.history.state.back = path;
};

export const clearRouter = () => {
  router.back.mockClear();
  router.push.mockClear();
  setRouteBack(null);
};

export const useRouter = () => router;

const contentPages = new Map<string, Root>();

export const setContentPages = (pages: Record<string, Root>) => {
  contentPages.clear();
  for (const [path, page] of Object.entries(pages)) {
    contentPages.set(path, page);
  }
};

/** The pages the API was asked for, each by the address it was asked at. */
export const requestedDocuments: string[] = [];

export const clearContentPages = () => {
  contentPages.clear();
  requestedDocuments.length = 0;
};

/** Where the API serves each page with a table of its own, by its path. */
const OWN: Record<string, string> = {
  "/api/web/site/home": "/",
  "/api/web/site/about": "/about-us",
  "/api/web/site/connect": "/connect",
};

/** Where the API serves a page the admin wrote, ahead of its slug. */
const WRITTEN = "/api/web/content/";

/** The path of the page an address of the API serves, if it serves one. */
const pathOf = (address: string): string | undefined =>
  OWN[address] ??
  (address.startsWith(WRITTEN)
    ? `/${address.slice(WRITTEN.length)}`
    : undefined);

/**
 * What answers the API in a test: a page is one of those a test set, or a
 * 404, and anything else is asked of the `$fetch` the test stubs.
 */
const answer: Stub = (address, request) => {
  const path = pathOf(address);
  if (path === undefined) {
    return (globalThis as unknown as { $fetch: Stub }).$fetch(address, request);
  }
  requestedDocuments.push(address);
  const page = contentPages.get(path);
  if (!page) {
    throw Object.assign(new Error(`404 ${address}`), { status: 404 });
  }
  return page;
};

export const usePress = (_name: "api", config = {}) =>
  makePress(answer, config);
