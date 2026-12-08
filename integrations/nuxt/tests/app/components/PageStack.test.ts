import { describe, expect, it } from "vitest";
import { mount } from "@vue/test-utils";
import { h } from "vue";

import PageStack from "#layers/bbf/app/components/PageStack.vue";

describe("PageStack", () => {
  it("draws its one part, the blocks of the page under one another", () => {
    const wrapper = mount(PageStack, {
      props: { config: {}, regions: { main: [] } },
      slots: { main: () => h("section", { class: "blocks" }) },
    });
    expect(wrapper.element.className).toBe("page-stack");
    expect(wrapper.find(".page-stack > section.blocks").exists()).toBe(true);
  });

  it("is empty for a page with nothing in it", () => {
    const wrapper = mount(PageStack, {
      props: { config: {}, regions: {} },
    });
    expect(wrapper.find(".page-stack").element.children).toHaveLength(0);
  });
});
