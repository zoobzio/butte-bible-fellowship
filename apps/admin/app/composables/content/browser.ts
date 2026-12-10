import type { ContentRecord, ContentResource } from "@bbf/schema/types";

import type { Api, QueryOf } from "~/types/api";
import type {
  BrowserFetch,
  BrowserFolder,
  BrowserRefresh,
} from "~/types/content";

import { contentResource } from "@bbf/schema";
import {
  accessBrowser,
  createBrowser,
  navigateTo,
  useRequest,
  useRoute,
} from "#imports";
import { useApi } from "~/composables/api";
import { useContentRequests } from "~/composables/content/tasks";
import { CONTENT_BROWSER, browse } from "~/constants/content";
import { isNotFound } from "~/utils/errors";
import { answered } from "~/utils/listing";
import {
  samePath,
  toContentQuery,
  toCrumbs,
  toListing,
  toPath,
  toPathQuery,
} from "~/utils/folders";

/**
 * What a path of the content names, asked of the API in one request, of the
 * path and of what the folder it may name is searched and sorted by.
 */
const read = (
  api: Api,
  path: readonly string[],
  query: Record<string, number | string>,
) =>
  api.content.get({
    query: { ...query, ...toPathQuery(path) } as QueryOf<"getContent">,
  });

/**
 * What the open folder holds, over the API: the folders inside it and the
 * documents filed in it, asked for in one request, of the folder's own
 * path. The browser is wired at module scope, so the client is asked for
 * as each fetch is made.
 */
export const useFolderFetch =
  (): BrowserFetch<ContentRecord> =>
  async ({ path, ...search }) => {
    const resource = contentResource.parse(
      await read(useApi(), path, toContentQuery(search)),
    );
    return toListing(resource, path);
  };

/**
 * The poll of the browser's sync, over the same request as its fetch: the
 * open folder, asked for with the mark it was last read at. The API
 * answers null where the content still stands, and the folder as it now
 * is, with the mark to ask with next, where anything was added, changed or
 * removed.
 */
export const useFolderRefresh =
  (): BrowserRefresh<ContentRecord> =>
  async ({ path, since, ...search }) => {
    const data = await read(useApi(), path, {
      ...toContentQuery(search),
      since,
    });
    return answered(data) ? toListing(contentResource.parse(data), path) : null;
  };

/**
 * The content browser: the config of the constants over the API. A
 * document's edit is the way to its page, under the folder that is open.
 * Its move, and a folder's rename, move and delete, are left as requests
 * for the content page to carry out, each of a move with the path of what
 * was picked up. The rows select,
 * folders and documents alike, and the removal of the ones selected is
 * left as a request too. The layer's factory
 * names the columns, the actions and the root from the prose as the
 * browser is built in setup, in the visitor's locale.
 *
 * What is built in, each of the site's own assets nothing was uploaded
 * over and the folders they are in, each marked on its record, is read and
 * never written: a move, a rename or a removal asked of it leaves no
 * request, and it is left out of the ones selected to remove. The page
 * hides the ways to ask, and the API refuses all the same.
 *
 * The browser syncs: each poll asks for the open folder with the mark it
 * was last read at, and the API answers only where the content has changed
 * since, with the folder as it now stands, which lands without the browser
 * loading.
 */
/** Whether a folder the browser lists is built in: its record's own mark. */
const builtIn = (folder: BrowserFolder<ContentRecord>): boolean =>
  folder.values?.locked === true;

export const useContentBrowser = createBrowser<ContentRecord>("content", {
  ...CONTENT_BROWSER,
  fetch: useFolderFetch(),
  refresh: useFolderRefresh(),
  actions: {
    edit: {
      label: "admin.editor.edit",
      action: (record) => {
        navigateTo(browse([...useContentBrowser().pathKeys, record.slug]));
      },
    },
    move: {
      label: "admin.content.move",
      action: (record) => {
        if (record.locked) return;
        useContentRequests().value.held = {
          kind: "document",
          path: [...useContentBrowser().pathKeys, record.slug],
          name: record.slug,
        };
      },
    },
  },
  folderActions: {
    rename: {
      label: "admin.content.rename",
      action: (asked) => {
        if (builtIn(asked)) return;
        useContentRequests().value.renaming = asked;
      },
    },
    move: {
      label: "admin.content.move",
      action: (asked) => {
        if (builtIn(asked)) return;
        useContentRequests().value.held = {
          kind: "folder",
          path: [...useContentBrowser().pathKeys, asked.key],
          name: asked.label,
        };
      },
    },
    remove: {
      label: "admin.editor.delete",
      icon: "remove",
      action: (asked) => {
        if (builtIn(asked)) return;
        useContentRequests().value.removing = asked;
      },
    },
  },
  bulkActions: {
    remove: {
      label: "admin.editor.delete",
      action: (selected, folders) => {
        const browser = useContentBrowser();
        const fixed = new Set([
          ...browser.files
            .filter((file) => file.locked)
            .map((file) => file.slug),
          ...browser.folders.filter(builtIn).map((folder) => folder.key),
        ]);
        useContentRequests().value.removingSelected = {
          documents: [...selected].filter((key) => !fixed.has(key)),
          folders: [...folders].filter((key) => !fixed.has(key)),
        };
      },
    },
  },
});

/**
 * The path the page's address names, under the content's own page: the
 * folder it browses, or the document it edits. None at the top.
 */
export const useContentPath = (): string[] => toPath(useRoute().params.path);

/**
 * What the page's address names, asked of the API in one request:
 * a folder with what it holds, a document, or nothing where the path names
 * neither. The address is all that is read to ask: its path is the
 * request's, and the trail over a folder is that path's own names, so
 * nothing is waited on before the request is made.
 *
 * A folder is put in the browser as it comes back: the browser stands in
 * it, on the trail its path spells, and lists what it holds. Arrived at
 * from another folder, it is asked for with nothing searched for, and the
 * search is dropped with the selection, as they are on any move; come back
 * to, it is asked for as the browser was left, its sort and its search
 * kept. Every visit asks: what a folder holds may have changed since. A
 * folder put in place marks the browser's sync with the mark it came
 * with, as a fetch of the browser's own does, so the next poll asks from
 * there, a whole interval off. A document
 * leaves the browser where it stands.
 */
export const useContentRequest = (
  browser: ReturnType<typeof useContentBrowser>,
  path: readonly string[],
) => {
  const api = useApi();
  const state = accessBrowser<ContentRecord>(browser.id);

  return useRequest(
    `content:${browse(path)}`,
    async (): Promise<ContentResource | null> => {
      const moved = !samePath(browser.pathKeys, path);
      const query = toContentQuery({
        sortField: browser.sortField,
        sortDirection: browser.sortDirection,
        query: moved ? "" : browser.query.text,
        filters: moved ? [] : browser.query.filters,
      });
      let resource: ContentResource;
      try {
        resource = contentResource.parse(await read(api, path, query));
      } catch (caught) {
        if (isNotFound(caught)) return null;
        throw caught;
      }
      if (resource.kind === "folder") {
        const { folders, files } = toListing(resource, path);
        if (moved) {
          state.path = toCrumbs(path);
          state.clauses = [];
          state.draft = "";
        }
        state.selected = new Set();
        state.selectedFolders = new Set();
        state.folders = folders;
        state.files = files;
        state.initialized = true;
        browser.sync?.mark(resource.since);
      }
      return resource;
    },
  );
};
