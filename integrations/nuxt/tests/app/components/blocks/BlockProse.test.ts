import type { Root } from "hast";

import { describe, expect, it } from "vitest";
import { mount } from "@vue/test-utils";

import { useNuxtApp } from "#imports";
import BlockProse from "#layers/bbf/app/components/blocks/BlockProse";

const { $t } = useNuxtApp();

const heading = (tagName: string, id: string, value: string) => ({
  type: "element" as const,
  tagName,
  properties: { id },
  children: [{ type: "text" as const, value }],
});

const TREE: Root = {
  type: "root",
  children: [
    heading("h1", "our-vision", "Our Vision"),
    {
      type: "element",
      tagName: "p",
      properties: {},
      children: [{ type: "text", value: "What we hope for." }],
    },
    heading("h2", "dreams", "Dreams"),
  ],
};

describe("BlockProse", () => {
  it("lists the contents a block asks for with the site's own table of contents, beside the text", () => {
    const wrapper = mount(BlockProse, {
      props: { tree: TREE, draw: { toc: true } },
    });
    expect(wrapper.attributes("data-toc")).toBe("");
    const contents = wrapper.find(".f-block-prose-toc nav.toc");
    expect(contents.attributes("aria-label")).toBe($t.page.contents());
    expect(
      contents
        .findAll("li.toc-item")
        .map((item) => [
          item.attributes("data-depth"),
          item.text(),
          item.find("a").attributes("href"),
        ]),
    ).toEqual([
      ["1", "Our Vision", "#our-vision"],
      ["2", "Dreams", "#dreams"],
    ]);
    expect(wrapper.find(".f-block-prose-body h1").text()).toBe("Our Vision");
    // Foundation's plain one is not drawn under it.
    expect(wrapper.find(".f-toc").exists()).toBe(false);
  });

  it("draws the text alone where a block asks for no contents", () => {
    const wrapper = mount(BlockProse, { props: { tree: TREE } });
    expect(wrapper.attributes("data-toc")).toBeUndefined();
    expect(wrapper.find(".toc").exists()).toBe(false);
    expect(wrapper.find("h1").text()).toBe("Our Vision");
  });
});
