import { afterEach, describe, expect, it, vi } from "vitest";
import { flushPromises } from "@vue/test-utils";

import { clearNuxtStateRegistry } from "#imports";
import { withSetup } from "@bbf/nuxt/testing/mount";
import { HOME_PAGE, serve } from "#test/support/builder";
import {
  usePageBuilder,
  usePagePublishing,
  usePageRequest,
  useSitePages,
} from "~/composables/pages/builder";

/** The editor over the home page, opened as its page opens it. */
const open = async (page: Record<string, unknown> = HOME_PAGE) => {
  clearNuxtStateRegistry();
  const api = serve(page);
  const fetch = vi.fn(api.fetch);
  vi.stubGlobal("$fetch", fetch);
  const pages = withSetup(useSitePages).result;
  const { data } = await usePageRequest(pages, HOME_PAGE.id);
  const builder = withSetup(() => usePageBuilder(pages)).result;
  await flushPromises();
  return { api, fetch, pages, builder, found: data.value };
};

/** The requests that were made, each as its method and its address. */
const asked = (fetch: ReturnType<typeof vi.fn>) =>
  fetch.mock.calls.map(([url, request]) => [request?.method ?? "GET", url]);

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("usePageRequest", () => {
  it("reads the tree and the page whole, and opens it", async () => {
    const { fetch, pages, found } = await open();
    expect(found).toBe(true);
    expect(asked(fetch).slice(0, 2)).toEqual([
      ["GET", "/api/pages"],
      ["GET", `/api/pages/${HOME_PAGE.id}`],
    ]);
    expect(pages.page).toMatchObject({ id: HOME_PAGE.id, revision: 4 });
    expect(pages.draft?.regions).toEqual(HOME_PAGE.regions);
  });

  it("is false where no page has the id, and passes on what else goes wrong", async () => {
    clearNuxtStateRegistry();
    vi.stubGlobal("$fetch", vi.fn(serve().fetch));
    const pages = withSetup(useSitePages).result;
    expect((await usePageRequest(pages, "nowhere")).data.value).toBe(false);

    clearNuxtStateRegistry();
    vi.stubGlobal(
      "$fetch",
      vi.fn(async () => {
        throw new Error("The server is away.");
      }),
    );
    await expect(
      usePageRequest(withSetup(useSitePages).result, HOME_PAGE.id),
    ).rejects.toThrow("The server is away.");
  });
});

describe("usePageBuilder", () => {
  /** The blocks service of the page's one region, as the page asks for it. */
  const main = (builder: ReturnType<typeof usePageBuilder>) =>
    withSetup(() =>
      builder.blocks({
        id: `page-${HOME_PAGE.id}-main`,
        name: "main",
        scope: HOME_PAGE.id,
        blocks: HOME_PAGE.regions.main,
      }),
    ).result;

  it("makes the blocks of a region, with the site's blocks on offer by name", async () => {
    const { builder } = await open();
    const service = main(builder);
    expect(service.id).toBe(`page-${HOME_PAGE.id}-main`);
    expect(service.blocks).toEqual(HOME_PAGE.regions.main);
    expect(service.roster.map((offer) => [offer.type, offer.label])).toEqual([
      ["hero", "Hero"],
      ["header", "Header"],
      ["prose", "Text"],
      ["events", "Upcoming events"],
      ["calendar", "Calendar"],
      ["timeline", "Sermon archive"],
      ["sermons", "Latest sermons"],
    ]);
  });

  it("starts clean", async () => {
    const { builder } = await open();
    expect(builder.dirty.value).toBe(false);
    expect(builder.saving.value).toBe(false);
    expect(builder.conflict.value).toBe(false);
    expect(builder.errors.value).toEqual([]);
  });

  it("writes an edit of a list to the draft as it is made, and puts it back on a revert", async () => {
    const { builder, pages } = await open();
    main(builder).remove("sermons");
    await flushPromises();
    expect(pages.draft?.regions.main).toEqual([HOME_PAGE.regions.main[0]]);
    expect(builder.dirty.value).toBe(true);

    builder.revert();
    await flushPromises();
    expect(builder.dirty.value).toBe(false);
    expect(pages.draft?.regions).toEqual(HOME_PAGE.regions);
  });

  it("saves the draft whole, over the revision the page was read at", async () => {
    const { builder, fetch } = await open();
    main(builder).remove("sermons");
    await builder.save();
    expect(fetch).toHaveBeenCalledWith(`/api/pages/${HOME_PAGE.id}/content`, {
      method: "PUT",
      body: {
        kind: "stack",
        config: {},
        regions: { main: [HOME_PAGE.regions.main[0]] },
        revision: 4,
      },
    });
    expect(builder.dirty.value).toBe(false);
    expect(builder.errors.value).toEqual([]);
  });

  it("keeps the draft of a page written since, until it is saved over what is held", async () => {
    const { api, builder, fetch, pages } = await open();
    main(builder).remove("sermons");
    api.refuse();
    await builder.save();
    expect(builder.conflict.value).toBe(true);
    expect(builder.dirty.value).toBe(true);
    expect(builder.errors.value).toEqual([]);

    await builder.overwrite();
    expect(builder.conflict.value).toBe(false);
    expect(builder.dirty.value).toBe(false);
    expect(fetch.mock.calls.at(-1)![1].body).not.toHaveProperty("revision", 4);
    expect(pages.page?.revision).toBe(10);
  });

  it("reads a page written since again, in the draft's place", async () => {
    const { api, builder, pages } = await open();
    main(builder).remove("sermons");
    api.refuse();
    await builder.save();
    await builder.refresh();
    await flushPromises();
    expect(builder.conflict.value).toBe(false);
    expect(builder.dirty.value).toBe(false);
    expect(pages.page?.revision).toBe(9);
    expect(pages.draft?.regions).toEqual(HOME_PAGE.regions);
  });

  it("says what went wrong with a write, until the next try", async () => {
    const { builder, fetch } = await open();
    main(builder).remove("sermons");
    fetch.mockRejectedValueOnce(new Error("The server is away."));
    await builder.save();
    expect(builder.errors.value).toEqual(["The server is away."]);
    expect(builder.dirty.value).toBe(true);
    await builder.save();
    expect(builder.errors.value).toEqual([]);
  });
});

describe("usePagePublishing", () => {
  const publishing = async () => {
    const opened = await open();
    return {
      ...opened,
      site: withSetup(() => usePagePublishing(opened.pages)).result,
    };
  };

  it("says whether the page is on the site, takes it off, and lets it back on", async () => {
    const { site, fetch } = await publishing();
    expect(site.page.value).toMatchObject({ id: HOME_PAGE.id });
    expect(site.published.value).toBe(true);
    expect(site.busy.value).toBe(false);
    await site.toggle();
    expect(fetch).toHaveBeenCalledWith(`/api/pages/${HOME_PAGE.id}/published`, {
      method: "DELETE",
    });
    expect(site.published.value).toBe(false);
    await site.toggle();
    expect(fetch).toHaveBeenCalledWith(`/api/pages/${HOME_PAGE.id}/published`, {
      method: "PUT",
    });
    expect(site.published.value).toBe(true);
  });

  it("says what went wrong, until the next try", async () => {
    const { site, fetch } = await publishing();
    fetch.mockRejectedValueOnce(new Error("The server is away."));
    await site.unpublish();
    expect(site.error.value).toBe("The server is away.");
    expect(site.published.value).toBe(true);
    await site.unpublish();
    expect(site.error.value).toBeNull();
  });
});
