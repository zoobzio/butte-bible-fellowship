import { afterEach, describe, expect, it, vi } from "vitest";
import { flushPromises } from "@vue/test-utils";

import { BlockEditor, NuxtPage, Page as PageView } from "#components";
import { clearNuxtStateRegistry, setRoutePath } from "#imports";
import { mountSuspended, withSetup } from "@bbf/nuxt/testing/mount";
import { HOME_PAGE, serve } from "#test/support/builder";
import { head } from "#test/support/head";
import PageHeader from "#layers/bbf/app/components/PageHeader.vue";
import SaveBar from "~/components/SaveBar.vue";
import Page from "~/pages/pages/[id].vue";
import Tab from "~/pages/pages/[id]/page.vue";
import { usePageRequest, useSitePages } from "~/composables/pages/builder";

/** The API of the tests, over a page, and the address of the page. */
const serving = (page: Record<string, unknown>) => {
  clearNuxtStateRegistry();
  const api = serve(page);
  const fetch = vi.fn(api.fetch);
  vi.stubGlobal("$fetch", fetch);
  setRoutePath(`/pages/${HOME_PAGE.id}/page`, { id: HOME_PAGE.id });
  return { api, fetch };
};

/** The page of the home page in the admin: its header, over its tab. */
const visitPage = async (page: Record<string, unknown> = HOME_PAGE) => {
  const served = serving(page);
  const mounted = await mountSuspended(Page);
  await flushPromises();
  return { ...mounted, ...served };
};

/** The Page tab of the home page, the page around it having opened it. */
const visit = async (page: Record<string, unknown> = HOME_PAGE) => {
  const served = serving(page);
  await usePageRequest(withSetup(useSitePages).result, HOME_PAGE.id);
  const mounted = await mountSuspended(Tab);
  await flushPromises();
  return { ...mounted, ...served };
};

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("a page of the site, in the admin", () => {
  it("heads the page with its title, its address, the way back to the pages, and its tabs over the one being read", async () => {
    const { wrapper, error } = await visitPage();
    expect(error).toBeUndefined();
    expect(wrapper.findComponent(PageHeader).props()).toMatchObject({
      title: "Home",
      description: "/",
      back: { label: "Pages", to: "/pages", icon: "chevron-left" },
      tabs: [{ label: "Page", to: `/pages/${HOME_PAGE.id}/page` }],
    });
    expect(wrapper.findComponent(NuxtPage).exists()).toBe(true);
    expect(head()).toEqual({ title: "Home" });
  });

  it("says whether the page is on the site, and takes it off or lets it on", async () => {
    const { wrapper, fetch } = await visitPage();
    const status = wrapper.find(".page-status");
    expect(status.text()).toBe("Published");
    expect(status.attributes("data-status")).toBe("published");
    const button = wrapper.find("button.page-publish");
    expect(button.text()).toBe("Unpublish");
    await button.trigger("click");
    await flushPromises();
    expect(fetch).toHaveBeenCalledWith(`/api/pages/${HOME_PAGE.id}/published`, {
      method: "DELETE",
    });
    expect(wrapper.find(".page-status").text()).toBe("Draft");
    expect(button.text()).toBe("Publish");
  });

  it("says what went wrong where the page could not be taken off", async () => {
    const { wrapper, fetch } = await visitPage();
    expect(wrapper.find(".page-error").exists()).toBe(false);
    fetch.mockRejectedValueOnce(new Error("The server is away."));
    await wrapper.find("button.page-publish").trigger("click");
    await flushPromises();
    expect(wrapper.find('.page-error[role="alert"]').text()).toBe(
      "The server is away.",
    );
  });

  it("throws a 404 where no page has the id", async () => {
    clearNuxtStateRegistry();
    vi.stubGlobal("$fetch", vi.fn(serve().fetch));
    setRoutePath("/pages/nowhere/page", { id: "nowhere" });
    const { error } = await mountSuspended(Page);
    expect(error).toMatchObject({ statusCode: 404, message: "Page not found" });
  });
});

describe("the Page tab, where a page is built", () => {
  it("draws the page in the layout of its kind, each region's blocks edited where they stand", async () => {
    const { wrapper } = await visit();
    const page = wrapper.findComponent(PageView);
    expect(page.find(".f-page").attributes()).toMatchObject({
      "data-kind": "stack",
      "data-status": "drawn",
    });
    const region = page.find('.page-stack .f-page-region[data-region="main"]');
    const editor = region.findComponent(BlockEditor);
    expect(editor.props("service").blocks).toEqual(HOME_PAGE.regions.main);
    expect(
      editor.findAll(".f-block-editor-label").map((label) => label.text()),
    ).toEqual(["Hero", "Latest sermons"]);
    expect(editor.find(".f-block-editor-row .f-block-hero h1").text()).toBe(
      "Discover God’s",
    );
    expect(editor.find(".f-block-editor-row .f-block-cards").text()).toContain(
      "Faith & Works",
    );
  });

  it("sets a bar over each block: its grip, its name, and the buttons that edit it and take it off", async () => {
    const { wrapper } = await visit();
    const rows = wrapper.findAll(".f-block-editor-row");
    expect(rows.map((row) => row.attributes("data-type"))).toEqual([
      "hero",
      "sermons",
    ]);
    const hero = rows[0]!.find('.f-block-editor-bar[role="toolbar"]');
    expect(hero.attributes("aria-label")).toBe("Hero");
    expect(hero.find(".f-block-editor-handle").exists()).toBe(true);
    expect(hero.find("button.f-block-editor-edit").exists()).toBe(true);
    expect(hero.find("button.f-block-editor-remove").exists()).toBe(true);
  });

  it("ends the blocks in the button that adds one, and takes a block off from its bar", async () => {
    const { wrapper } = await visit();
    expect(
      wrapper.find(".f-block-editor-footer button.f-block-editor-add").exists(),
    ).toBe(true);

    await wrapper.findAll("button.f-block-editor-remove")[1]!.trigger("click");
    await flushPromises();
    expect(wrapper.findAll(".f-block-editor-row")).toHaveLength(1);
    expect(wrapper.findComponent(SaveBar).props("dirty")).toBe(true);
  });

  it("ends in the bar that saves the page, with nothing to do until a block changes", async () => {
    const { wrapper, fetch } = await visit();
    const bar = wrapper.findComponent(SaveBar);
    expect(bar.props()).toEqual({
      dirty: false,
      open: false,
      saving: false,
      errors: [],
    });
    wrapper.findComponent(BlockEditor).props("service").remove("sermons");
    await flushPromises();
    expect(bar.props("dirty")).toBe(true);
    await wrapper.find("button.save-bar-save").trigger("click");
    await flushPromises();
    expect(fetch).toHaveBeenCalledWith(
      `/api/pages/${HOME_PAGE.id}/content`,
      expect.objectContaining({ method: "PUT" }),
    );
    expect(bar.props("dirty")).toBe(false);
  });

  it("puts the blocks back as they were saved from the bar", async () => {
    const { wrapper } = await visit();
    const service = wrapper.findComponent(BlockEditor).props("service");
    service.remove("sermons");
    await flushPromises();
    await wrapper.find("button.save-bar-reset").trigger("click");
    await flushPromises();
    expect(service.blocks).toEqual(HOME_PAGE.regions.main);
  });

  it("asks what to do with a page that was written since: save over it, or load it again", async () => {
    const { wrapper, api } = await visit();
    expect(wrapper.find(".page-builder-conflict").exists()).toBe(false);
    wrapper.findComponent(BlockEditor).props("service").remove("sermons");
    await flushPromises();
    api.refuse();
    await wrapper.find("button.save-bar-save").trigger("click");
    await flushPromises();
    const conflict = wrapper.find('.page-builder-conflict[role="alert"]');
    expect(conflict.find("p").text()).toBe(
      "This page was changed by someone else since you opened it.",
    );
    expect(conflict.find(".page-builder-overwrite").text()).toBe(
      "Save over it",
    );
    await conflict.find(".page-builder-refresh").trigger("click");
    await flushPromises();
    expect(wrapper.find(".page-builder-conflict").exists()).toBe(false);
    expect(wrapper.findComponent(SaveBar).props("dirty")).toBe(false);

    wrapper.findComponent(BlockEditor).props("service").remove("sermons");
    await flushPromises();
    api.refuse();
    await wrapper.find("button.save-bar-save").trigger("click");
    await flushPromises();
    await wrapper.find(".page-builder-overwrite").trigger("click");
    await flushPromises();
    expect(wrapper.find(".page-builder-conflict").exists()).toBe(false);
    expect(api.held().regions).toEqual({
      main: [HOME_PAGE.regions.main[0]],
    });
  });

  it("says so where the page cannot be drawn, and lists nothing", async () => {
    const { wrapper } = await visit({ ...HOME_PAGE, kind: "poster" });
    expect(wrapper.find('.page-builder-notice[role="alert"]').text()).toBe(
      "This page can’t be drawn as it is stored.",
    );
    expect(wrapper.findComponent(BlockEditor).exists()).toBe(false);
  });
});
