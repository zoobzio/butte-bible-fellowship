import type { Component } from "vue";

import { describe, expect, it, vi } from "vitest";
import { mount } from "@vue/test-utils";
import { defineComponent, h } from "vue";

import { ABOUT_PAGE, CONNECT_PAGE } from "#test/support/records";
import SiteEditor from "~/components/SiteEditor.vue";
import { useDrafts } from "~/composables/drafts";
import { useAboutEditor } from "~/composables/site/about";
import { useConnectEditor } from "~/composables/site/connect";

/**
 * The panel as the editor of one of the site's pages draws it: over the
 * form that page builds, under the page that saves the whole of it.
 */
const mountPanel = <T>(build: () => T) => {
  let drafts!: ReturnType<typeof useDrafts>;
  const wrapper = mount(
    defineComponent({
      setup() {
        drafts = useDrafts();
        const editor = build();
        return () => h(SiteEditor as Component, { editor });
      },
    }),
    { attachTo: document.body },
  );
  return { wrapper, drafts };
};

const mountAbout = () => mountPanel(() => useAboutEditor(ABOUT_PAGE));

const mountConnect = () => mountPanel(() => useConnectEditor(CONNECT_PAGE));

const value = (wrapper: ReturnType<typeof mount>, id: string) =>
  (wrapper.find(`#${id}`).element as HTMLInputElement).value;

describe("SiteEditor", () => {
  it("draws the form it is given under its heading, every field filled", () => {
    const { wrapper } = mountAbout();
    const title = wrapper.find("h2.record-form-title");
    expect(title.text()).toBe("Metadata");
    expect(wrapper.find("form").attributes("aria-labelledby")).toBe(
      title.attributes("id"),
    );
    expect(value(wrapper, "about-title")).toBe("About Us");
    expect(value(wrapper, "about-description")).toBe("A clean canvas.");
    expect(wrapper.find("textarea#about-description").exists()).toBe(true);
  });

  it("is one column of plain fields: no picture among them, and none written as rich text", () => {
    const { wrapper } = mountConnect();
    expect(wrapper.find("input#connect-title").attributes("type")).toBe("text");
    expect(wrapper.find(".image-field").exists()).toBe(false);
    expect(wrapper.find('input[type="file"]').exists()).toBe(false);
    expect(wrapper.find(".f-data-form-rich-text").exists()).toBe(false);
    expect(wrapper.find(".f-data-editor").exists()).toBe(false);
    expect(wrapper.find("#connect-slug").exists()).toBe(false);
  });

  it("draws whichever page's form it is given: About Us is a title and a description", () => {
    const { wrapper } = mountAbout();
    expect(
      wrapper.findAll(".f-data-form-field label").map((label) => label.text()),
    ).toEqual(["Title", "Description"]);
    expect(value(wrapper, "about-title")).toBe("About Us");
    expect(wrapper.find("#about-heading").exists()).toBe(false);
    expect(wrapper.find(".f-data-form-rich-text").exists()).toBe(false);
  });

  it("draws the connect page's form: its header, then how to reach the church, a hint under the address and the hours", () => {
    const { wrapper } = mountConnect();
    expect(
      wrapper.findAll(".f-data-form-field label").map((label) => label.text()),
    ).toEqual([
      "Title",
      "Description",
      "Address",
      "Phone",
      "Fax",
      "Email",
      "Office hours",
    ]);
    expect(value(wrapper, "connect-address")).toBe(CONNECT_PAGE.address);
    expect(value(wrapper, "connect-hours")).toBe(CONNECT_PAGE.hours);
    expect(wrapper.find("textarea#connect-hours").exists()).toBe(true);
    expect(
      wrapper.findAll(".f-data-form-field-hint").map((hint) => hint.text()),
    ).toEqual([
      "The full street address. Also used for the map.",
      "One entry per line.",
    ]);
  });

  it("labels every control, with no hint under any of About Us's", () => {
    const { wrapper } = mountAbout();
    const labels = wrapper.findAll("label");
    expect(labels.length).toBe(2);
    for (const label of labels) {
      const id = label.attributes("for");
      expect(id).toBeDefined();
      expect(wrapper.find(`#${id}`).exists(), id).toBe(true);
    }
    expect(wrapper.find(".f-data-form-field-hint").exists()).toBe(false);
  });

  it("saves without the browser's own checks, and keeps neither a title nor a button of its own", () => {
    const { wrapper } = mountAbout();
    expect(wrapper.find("form").attributes("novalidate")).toBeDefined();
    expect(wrapper.find(".f-data-form-title").exists()).toBe(false);
    expect(wrapper.find('button[type="submit"]').exists()).toBe(false);
    expect(wrapper.find('button[type="reset"]').exists()).toBe(false);
    expect(wrapper.text()).not.toContain("Save");
  });

  it("hands the form in to the page that saves the whole of it", async () => {
    const changed = { ...ABOUT_PAGE, title: "Who We Are" };
    const fetch = vi.fn(async () => changed);
    vi.stubGlobal("$fetch", fetch);
    const { wrapper, drafts } = mountAbout();
    expect(drafts.dirty.value).toBe(false);
    expect(drafts.open.value).toBe(false);
    await wrapper.find("#about-title").setValue("Who We Are");
    expect(drafts.dirty.value).toBe(true);
    expect(drafts.open.value).toBe(true);
    await drafts.save();
    expect(fetch).toHaveBeenCalledWith("/api/site/about", {
      method: "PUT",
      body: expect.objectContaining({ title: "Who We Are" }),
    });
    expect(drafts.dirty.value).toBe(false);
    expect(value(wrapper, "about-title")).toBe("Who We Are");
  });

  it("is put back as it was last saved when the page resets", async () => {
    const { wrapper, drafts } = mountAbout();
    await wrapper.find("#about-title").setValue("Who We Are");
    drafts.reset();
    await wrapper.vm.$nextTick();
    expect(value(wrapper, "about-title")).toBe(ABOUT_PAGE.title);
    expect(drafts.dirty.value).toBe(false);
  });

  it("shows what is wrong with a draft by its field, and hands what a save said went wrong to the page's bar", async () => {
    vi.stubGlobal(
      "$fetch",
      vi.fn(async () => {
        throw new Error("The server is away.");
      }),
    );
    const { wrapper, drafts } = mountConnect();
    await wrapper.find("#connect-address").setValue(" ");
    await drafts.save();
    await wrapper.vm.$nextTick();
    expect(wrapper.find("#connect-address-error").exists()).toBe(true);
    expect(wrapper.find("#connect-address").attributes("aria-invalid")).toBe(
      "true",
    );
    expect(drafts.errors.value).toEqual([]);

    await wrapper.find("#connect-address").setValue(CONNECT_PAGE.address);
    await drafts.save();
    await wrapper.vm.$nextTick();
    expect(drafts.errors.value).toEqual(["The server is away."]);
    expect(wrapper.find('[role="alert"]').exists()).toBe(false);
  });
});
