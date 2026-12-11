import { describe, expect, it } from "vitest";
import { mount } from "@vue/test-utils";

import BlockHeader from "#layers/bbf/app/components/blocks/BlockHeader.vue";

describe("BlockHeader", () => {
  it("draws the title as the page's heading, ruled off, over what the page says of itself", () => {
    const wrapper = mount(BlockHeader, {
      props: { title: "About Us", description: "A clean canvas." },
    });
    expect(wrapper.element.tagName).toBe("HEADER");
    expect(wrapper.element.className).toBe("block block-header");
    expect(wrapper.find("h1.block-header-title").text()).toBe("About Us");
    expect(wrapper.find("hr.block-header-rule").exists()).toBe(true);
    expect(wrapper.find("p.block-header-description").text()).toBe(
      "A clean canvas.",
    );
  });

  it("draws no line under a title that has none", () => {
    const wrapper = mount(BlockHeader, { props: { title: "About Us" } });
    expect(wrapper.find(".block-header-description").exists()).toBe(false);
  });

  it("has no settings, and draws none it is handed onto the page", () => {
    const wrapper = mount(BlockHeader, {
      props: { title: "About Us", draw: {} },
    });
    expect(wrapper.attributes("draw")).toBeUndefined();
  });
});
