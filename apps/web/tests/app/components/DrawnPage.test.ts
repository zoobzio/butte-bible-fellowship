import { describe, expect, it, vi } from "vitest";
import { mount } from "@vue/test-utils";

import { Blocks } from "#components";
import PageStack from "#layers/bbf/app/components/PageStack.vue";
import DrawnPage from "~/components/DrawnPage.vue";
import { HOME } from "#test/support/drawn";

describe("DrawnPage", () => {
  it("draws the page in the layout of its kind, the blocks of each part in the part's slot", () => {
    const wrapper = mount(DrawnPage, { props: { page: HOME } });
    const stack = wrapper.findComponent(PageStack);
    expect(stack.attributes("data-kind")).toBe("stack");
    expect(stack.props()).toEqual({ config: {}, regions: HOME.regions });
    const blocks = stack.findComponent(Blocks);
    expect(blocks.attributes("data-region")).toBe("main");
    expect(blocks.props("service").blocks).toEqual(HOME.regions.main);
  });

  it("draws each block from what the API answered, and asks for nothing more", () => {
    const fetch = vi.fn();
    vi.stubGlobal("$fetch", fetch);
    const wrapper = mount(DrawnPage, { props: { page: HOME } });
    expect(wrapper.find(".f-block-hero").text()).toContain("Discover God’s");
    expect(wrapper.find(".f-block-hero").text()).toContain(
      "Love, Grace & Truth",
    );
    expect(wrapper.find(".f-block-list").text()).toContain("Worship");
    expect(fetch).not.toHaveBeenCalled();
    vi.unstubAllGlobals();
  });

  it("draws a block of the site's own with the site's renderer", () => {
    const page = {
      ...HOME,
      regions: {
        main: [{ id: "title", type: "header", payload: { title: "About Us" } }],
      },
      entries: {
        main: {
          title: {
            status: "ready" as const,
            props: { title: "About Us", description: "A clean canvas." },
            error: null,
          },
        },
      },
    };
    const wrapper = mount(DrawnPage, { props: { page } });
    expect(wrapper.find(".block-header h1").text()).toBe("About Us");
    expect(wrapper.find(".block-header-description").text()).toBe(
      "A clean canvas.",
    );
  });

  it("leaves out a block the API could not answer, and draws the rest", () => {
    const page = {
      ...HOME,
      entries: {
        main: {
          ...HOME.entries.main,
          week: { status: "failed" as const, props: null, error: "No events." },
        },
      },
    };
    const wrapper = mount(DrawnPage, { props: { page } });
    expect(wrapper.find(".f-block-hero").exists()).toBe(true);
    expect(wrapper.find(".f-block-list").exists()).toBe(false);
  });

  it("draws nothing of a page of a kind the site has none of", () => {
    const wrapper = mount(DrawnPage, {
      props: { page: { ...HOME, kind: "poster" } },
    });
    expect(wrapper.findComponent(PageStack).exists()).toBe(false);
    expect(wrapper.find(".page-stack").exists()).toBe(false);
  });
});
