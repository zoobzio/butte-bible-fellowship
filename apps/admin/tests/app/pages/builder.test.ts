import { afterEach, describe, expect, it, vi } from "vitest";
import { flushPromises } from "@vue/test-utils";

import { BlockEditor, NuxtPage } from "#components";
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
  it("lists the blocks of each part of the page beside the page as the site draws it", async () => {
    const { wrapper } = await visit();
    const region = wrapper.find('.page-builder-region[data-region="main"]');
    const editor = region.findComponent(BlockEditor);
    expect(editor.props("service").blocks).toEqual(HOME_PAGE.regions.main);
    expect(
      editor.findAll(".f-block-editor-label").map((label) => label.text()),
    ).toEqual(["Hero", "Latest sermons"]);
    expect(editor.find(".f-block-editor-preview .f-block-hero").text()).toBe(
      "Discover God’s",
    );
  });

  it("sets each block on a card: its grip, its name, and a pencil and a bin that say what they do", async () => {
    const { wrapper } = await visit();
    const cards = wrapper.findAll(".f-block-editor-card");
    expect(cards.map((card) => card.attributes("data-type"))).toEqual([
      "hero",
      "sermons",
    ]);
    const [hero] = cards;
    expect(hero!.find(".f-block-editor-handle use").attributes("href")).toBe(
      "#drag",
    );
    const edit = hero!.find("button.f-block-editor-edit");
    expect(edit.attributes()).toMatchObject({
      "aria-label": "Edit Hero",
      title: "Edit Hero",
    });
    expect(edit.find("use").attributes("href")).toBe("#pencil");
    expect(edit.text()).toBe("");
    const remove = hero!.find("button.f-block-editor-remove");
    expect(remove.attributes("aria-label")).toBe("Remove Hero");
    expect(remove.find("use").attributes("href")).toBe("#trash");
  });

  it("heads the list with its name and a plus that adds a block, and takes a block off from its bin", async () => {
    const { wrapper } = await visit();
    expect(wrapper.find(".page-builder-heading h2").text()).toBe("Blocks");
    const add = wrapper.find(".page-builder-heading button.f-block-editor-add");
    expect(add.attributes("aria-label")).toBe("Add block");
    expect(add.find("use").attributes("href")).toBe("#add");

    await wrapper.findAll("button.f-block-editor-remove")[1]!.trigger("click");
    await flushPromises();
    expect(wrapper.findAll(".f-block-editor-card")).toHaveLength(1);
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
