import type { Adapter, Service as Blocks } from "@zoobzio/blocks";
import type { Actions, Service } from "@zoobzio/pages";

import { BlocksService, createBlocksState } from "@zoobzio/blocks";
import { usePage } from "@zoobzio/vue/composables/page";
import { ConflictError } from "openapi-press/error";

import {
  computed,
  createPages,
  reactive,
  ref,
  useAsyncData,
  useNuxtApp,
} from "#imports";
import { useSiteAdapters } from "#layers/bbf/app/composables/blocks";
import { SITE_KIND, SITE_KINDS } from "#layers/bbf/shared/constants/pages";
import { useApi } from "~/composables/api";
import { failure, isNotFound } from "~/utils/errors";

/** What an action of the pages answers with, as the service takes it. */
type Answer<K extends keyof Actions> = Actions[K] extends (
  ...args: never[]
) => Promise<infer T>
  ? T
  : never;

/** A page, as the API answered with it: the service reads it as it is. */
const page = <K extends keyof Actions>(answer: unknown) => answer as Answer<K>;

/** The revision a write found the page at, where the API refused it as stale. */
const staleAt = (error: unknown): number | undefined => {
  if (!(error instanceof ConflictError)) return undefined;
  const body = error.body as { revision?: unknown } | null;
  return typeof body?.revision === "number" ? body.revision : undefined;
};

/**
 * The pages of the site as the admin edits them, over the API. The
 * service is wired at module scope, so the client is asked for as each
 * call is made. A write the API refuses because the page was written
 * since is answered as stale, with the revision the page has come to:
 * the service keeps the draft, and the editor asks what to do with it.
 */
export const useSitePages = createPages("site", {
  kind: SITE_KIND,
  kinds: SITE_KINDS,
  tree: async () => page<"tree">(await useApi().pages.tree()),
  fetch: async (id) => page<"fetch">(await useApi().pages.get(id)),
  create: async (draft) =>
    page<"create">(await useApi().pages.create({ body: draft as never })),
  update: async (id, body) =>
    page<"update">(await useApi().pages.update(id, { body: body as never })),
  write: async (id, write) => {
    try {
      return page<"write">(
        await useApi().pages.write(id, { body: write as never }),
      );
    } catch (error) {
      const revision = staleAt(error);
      if (revision === undefined) throw error;
      return { stale: true, revision };
    }
  },
  publish: async (id) => page<"publish">(await useApi().pages.publish(id)),
  unpublish: async (id) =>
    page<"unpublish">(await useApi().pages.unpublish(id)),
  move: async (id, move) =>
    page<"move">(await useApi().pages.move(id, { body: move as never })),
  remove: async (id) => {
    await useApi().pages.remove(id);
  },
});

/**
 * Opens a page for the editor: the tree, once, and the page whole, read
 * again on every visit, over whatever draft the last visit left. False
 * where no page has the id.
 */
export const usePageRequest = (pages: Service, id: string) =>
  useAsyncData(`page:${id}`, async (): Promise<boolean> => {
    try {
      await pages.init();
      await pages.open(id, { force: true });
      return pages.page?.id === id;
    } catch (error) {
      if (isNotFound(error)) return false;
      throw error;
    }
  });

/** A write of the pages, tried: what it says went wrong is kept, until the next. */
const useAttempt = () => {
  const { $t } = useNuxtApp();
  const error = ref<string | null>(null);

  const attempt = async (write: () => Promise<unknown>) => {
    error.value = null;
    try {
      await write();
    } catch (cause) {
      error.value = failure(cause) ?? $t.admin.editor.failed();
    }
  };

  return { error, attempt };
};

/** The edits of a list of blocks that change what its page holds. */
const EDITS = ["inserted", "moved", "removed", "updated"] as const;

/**
 * The editor of the page that is open: a blocks service for each part its
 * kind draws, with the site's blocks on offer, each named in the reader's
 * language. An edit of a list is written to the draft as it is made, so
 * the draft is what the bar saves, and a block added or changed is asked
 * of the API for what it draws, as the site would draw it.
 *
 * `save` stores the draft and `revert` puts it back as it was saved.
 * Where the page was written since it was opened, `conflict` holds until
 * it is settled: `overwrite` stores the draft over what is held, and
 * `refresh` reads the page again in the draft's place. What any of them
 * says went wrong is in `errors`, until the next try.
 */
export const usePageBuilder = (pages: Service) => {
  const { $prosary } = useNuxtApp();

  /* The adapters as the editor lists them: their names resolved. */
  const adapters = Object.fromEntries(
    Object.entries<Adapter>(useSiteAdapters()).map(([type, adapter]) => [
      type,
      {
        ...adapter,
        label: $prosary.format(adapter.label as never),
        description: $prosary.format(adapter.description as never),
      },
    ]),
  ) as ReturnType<typeof useSiteAdapters>;

  const { regions, reading } = usePage(pages, (seed) => {
    const blocks: Blocks = new BlocksService(
      seed.id,
      {},
      reactive(createBlocksState(seed.blocks)),
      { adapters },
    );
    // The list as it stands, copied out of its container: the draft is
    // the page's own, and holds nothing of the editor's. A list of
    // blocks is plain data, as it is stored.
    const fill = () =>
      pages.fill(seed.name, JSON.parse(JSON.stringify(blocks.blocks)));
    for (const edit of EDITS) blocks.on(edit, fill);
    return blocks;
  });

  const { error, attempt } = useAttempt();

  return {
    regions,
    unread: computed(() => reading.value !== null && !reading.value.ok),
    dirty: computed(() => pages.drifted),
    saving: computed(() => pages.saving),
    conflict: computed(() => pages.conflict !== null),
    errors: computed(() => (error.value === null ? [] : [error.value])),
    save: () => attempt(() => pages.save()),
    overwrite: () => attempt(() => pages.save({ overwrite: true })),
    refresh: () => attempt(() => pages.refresh()),
    revert: () => {
      error.value = null;
      pages.revert();
    },
  };
};

/**
 * Whether the page that is open is on the site, and the way onto it and
 * off it: `publish` lets the page on, `unpublish` takes it off, and
 * `toggle` does whichever it is not. `busy` holds while a write of the
 * pages is out, and `error` what the last try said went wrong.
 */
export const usePagePublishing = (pages: Service) => {
  const { error, attempt } = useAttempt();
  const page = computed(() => pages.page);
  const published = computed(() => page.value?.status === "published");

  const publish = () =>
    attempt(async () => page.value && pages.publish(page.value.id));
  const unpublish = () =>
    attempt(async () => page.value && pages.unpublish(page.value.id));

  return {
    page,
    published,
    busy: computed(() => pages.saving),
    error,
    publish,
    unpublish,
    toggle: () => (published.value ? unpublish() : publish()),
  };
};
