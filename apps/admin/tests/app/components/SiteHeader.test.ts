import { describe, expect, it } from "vitest";
import { mount } from "@vue/test-utils";

import { setRoutePath } from "#imports";
import PageHeader from "#layers/bbf/app/components/PageHeader.vue";
import SiteHeader from "~/components/SiteHeader.vue";
import { SITE_PAGES } from "~/constants/site";
import { head } from "#test/support/head";

const mountHeader = (page: keyof typeof SITE_PAGES, path: string) => {
  setRoutePath(path);
  return mount(SiteHeader, { props: { page: SITE_PAGES[page] } });
};

describe("SiteHeader", () => {
  it("heads the page with its name and what of it is changed here", () => {
    const wrapper = mountHeader("about", "/pages/about-us/content");
    expect(wrapper.findComponent(PageHeader).props()).toMatchObject({
      title: "About Us",
      description:
        "The page title and description, and the church’s vision and beliefs.",
      action: undefined,
    });
    expect(wrapper.find(".page-header-actions").exists()).toBe(false);
    expect(head()).toEqual({ title: "About Us" });
  });

  it("leads back to the list of the site's pages", () => {
    const wrapper = mountHeader("connect", "/pages/connect/content");
    const back = wrapper.find("a.page-header-back");
    expect(back.text()).toBe("Pages");
    expect(back.attributes("href")).toBe("/pages");
  });

  it("offers Content as the first tab, and the only one yet, under the page's own address", () => {
    const wrapper = mountHeader("about", "/pages/about-us/content");
    expect(wrapper.findComponent(PageHeader).props("tabs")).toEqual([
      { label: "Content", to: "/pages/about-us/content" },
    ]);
    const tabs = wrapper.findAll(".page-header-tabs .f-tabs-trigger");
    expect(tabs.map((tab) => [tab.text(), tab.attributes("href")])).toEqual([
      ["Content", "/pages/about-us/content"],
    ]);
  });

  it("lights the tab while it is read, and none at the page's bare address", () => {
    const lit = (path: string) =>
      mountHeader("connect", path)
        .findAll(".page-header-tabs .f-tabs-trigger")
        .filter((tab) => tab.attributes("data-state") === "active")
        .map((tab) => tab.text());
    expect(lit("/pages/connect/content")).toEqual(["Content"]);
    expect(lit("/pages/connect")).toEqual([]);
  });
});
