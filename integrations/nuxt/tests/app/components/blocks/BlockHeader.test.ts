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

  it("is written where it stands only while it is edited", () => {
    const wrapper = mount(BlockHeader, {
      props: { title: "About Us", description: "A clean canvas." },
    });
    expect(wrapper.attributes("data-editing")).toBeUndefined();
    expect(wrapper.find("[contenteditable]").exists()).toBe(false);
  });

  it("hands on a title and a line as each was written, once it is left", async () => {
    const wrapper = mount(BlockHeader, {
      props: {
        title: "About Us",
        description: "A clean canvas.",
        editing: true,
      },
    });
    expect(wrapper.attributes("data-editing")).toBe("true");
    const title = wrapper.find("h1[data-editable]");
    title.element.textContent = "Who We Are";
    await title.trigger("blur");
    const line = wrapper.find("p[data-editable]");
    line.element.textContent = "A fresh canvas.";
    await line.trigger("blur");
    expect(wrapper.emitted("edit")).toEqual([
      [{ title: "Who We Are" }],
      [{ description: "A fresh canvas." }],
    ]);
  });

  it("keeps a title that was emptied, and takes away a line that was", async () => {
    const wrapper = mount(BlockHeader, {
      props: {
        title: "About Us",
        description: "A clean canvas.",
        editing: true,
      },
    });
    const title = wrapper.find("h1[data-editable]");
    title.element.textContent = " ";
    await title.trigger("blur");
    expect(wrapper.emitted("edit")).toBeUndefined();
    expect(title.text()).toBe("About Us");
    const line = wrapper.find("p[data-editable]");
    line.element.textContent = "";
    await line.trigger("blur");
    expect(wrapper.emitted("edit")).toEqual([[{ description: undefined }]]);
  });
});
