import { describe, expect, it } from "vitest";
import { mount } from "@vue/test-utils";

import { setRouteBack, setRoutePath, useRouter } from "#imports";
import PageHeader from "#layers/bbf/app/components/PageHeader.vue";

const TABS = [
  { label: "Profile", to: "/people/1/profile" },
  { label: "Sermons", to: "/people/1/sermons" },
];

describe("PageHeader", () => {
  it("titles the page, and offers the one thing to do beside it", () => {
    const wrapper = mount(PageHeader, {
      props: { title: "Staff", to: "/people/new", action: "New person" },
    });
    expect(wrapper.find("h1.page-header-title").text()).toBe("Staff");
    const action = wrapper.find(".page-header-actions a.page-header-action");
    expect(action.attributes("href")).toBe("/people/new");
    expect(action.text()).toBe("New person");
  });

  it("offers the one thing to do as a button when it leads to no page, and says when it is asked for", async () => {
    const wrapper = mount(PageHeader, {
      props: { title: "Staff", action: "New person" },
    });
    expect(wrapper.find("a.page-header-action").exists()).toBe(false);
    const action = wrapper.find(".page-header-actions button");
    expect(action.classes()).toEqual(["page-header-action"]);
    expect(action.attributes("type")).toBe("button");
    expect(action.text()).toBe("New person");
    expect(wrapper.emitted("action")).toBeUndefined();
    await action.trigger("click");
    expect(wrapper.emitted("action")).toEqual([[]]);
  });

  it("says what the page is, under its title, when told", () => {
    const wrapper = mount(PageHeader, {
      props: { title: "Staff", description: "Who serves the church." },
    });
    const heading = wrapper.find(".page-header-heading");
    expect(heading.find("h1").text()).toBe("Staff");
    expect(heading.find("p.page-header-description").text()).toBe(
      "Who serves the church.",
    );
    expect(
      mount(PageHeader, { props: { title: "Staff" } })
        .find(".page-header-description")
        .exists(),
    ).toBe(false);
  });

  it("takes what else a page offers beside the title, after the link", () => {
    const wrapper = mount(PageHeader, {
      props: { title: "Jane Doe", to: "/people/new", action: "New person" },
      slots: { actions: '<button class="menu">Actions</button>' },
    });
    const actions = wrapper.find(".page-header-actions");
    expect(
      [...actions.element.children].map((child) => child.className),
    ).toEqual(["page-header-action", "menu"]);
  });

  it("offers the way back to the page above, over the title", () => {
    const wrapper = mount(PageHeader, {
      props: { title: "Jane Doe", back: { label: "Staff", to: "/people" } },
    });
    const heading = wrapper.find(".page-header-heading");
    expect(
      [...heading.element.children].map((child) => child.className),
    ).toEqual(["page-header-back", "page-header-title", "page-header-rule"]);
    const back = heading.find("a.page-header-back");
    expect(back.attributes("href")).toBe("/people");
    expect(back.text()).toBe("Staff");
    expect(back.find("svg").exists()).toBe(false);
    const iconed = mount(PageHeader, {
      props: {
        title: "Jane Doe",
        back: { label: "Staff", to: "/people", icon: "chevron-left" },
      },
    }).find("a.page-header-back");
    expect(iconed.find("svg").attributes("aria-hidden")).toBe("true");
    expect(iconed.find("use").attributes("href")).toBe("#chevron-left");
    expect(iconed.text()).toBe("Staff");
    expect(
      mount(PageHeader, { props: { title: "Staff" } })
        .find(".page-header-back")
        .exists(),
    ).toBe(false);
  });

  it("offers the record's pages as tabs under the title, each a link", () => {
    setRoutePath("/people/1/sermons", { id: "1" });
    const wrapper = mount(PageHeader, {
      props: { title: "Jane Doe", tabs: TABS },
    });
    const tabs = wrapper.findAll(".page-header-tabs .f-tabs-trigger");
    expect(
      tabs.map((tab) => [
        tab.element.tagName,
        tab.text(),
        tab.attributes("href"),
        tab.attributes("data-state"),
      ]),
    ).toEqual([
      ["A", "Profile", "/people/1/profile", "inactive"],
      ["A", "Sermons", "/people/1/sermons", "active"],
    ]);
    expect(wrapper.find('[role="tablist"]').exists()).toBe(true);
  });

  it("lights the tab of the page being read, or of a page under it", () => {
    setRoutePath("/people/1/profile/photo", { id: "1" });
    const wrapper = mount(PageHeader, {
      props: { title: "Jane Doe", tabs: TABS },
    });
    expect(wrapper.find('.f-tabs-trigger[data-state="active"]').text()).toBe(
      "Profile",
    );
  });

  it("offers nothing when there is nothing to do", () => {
    const wrapper = mount(PageHeader, { props: { title: "New person" } });
    expect(wrapper.find("h1").text()).toBe("New person");
    expect(wrapper.find("a").exists()).toBe(false);
    expect(wrapper.find(".page-header-actions").exists()).toBe(false);
    expect(wrapper.find(".page-header-tabs").exists()).toBe(false);
    expect(wrapper.find(".page-header-body").exists()).toBe(false);
    expect(
      mount(PageHeader, { props: { title: "New person", tabs: [] } })
        .find(".page-header-tabs")
        .exists(),
    ).toBe(false);
  });

  it("rules the title off beneath, for an app that draws the rule", () => {
    const wrapper = mount(PageHeader, {
      props: { title: "Sermons", description: "The latest messages." },
    });
    expect(wrapper.find("h1 + hr.page-header-rule").exists()).toBe(true);
    expect(wrapper.find("hr + p.page-header-description").text()).toBe(
      "The latest messages.",
    );
  });

  it("renders what it is handed under everything else of the header", () => {
    const wrapper = mount(PageHeader, {
      props: { title: "Sermons", description: "The latest messages." },
      slots: { default: '<div class="highlight" />' },
    });
    expect(
      wrapper
        .find(".page-header-row + .page-header-body > .highlight")
        .exists(),
    ).toBe(true);
    expect(wrapper.find(".page-header-actions").exists()).toBe(false);
  });

  it("leads the title with the step back, under a label given alone", () => {
    setRoutePath("/events/potluck");
    const wrapper = mount(PageHeader, {
      props: { title: "Potluck", back: "Back" },
    });
    const back = wrapper.find(".page-header-heading > a.page-header-back");
    expect(back.text()).toBe("Back");
    expect(back.attributes("href")).toBe("/events");
    expect(back.find("use").attributes("href")).toBe("#chevron-left");
    expect(back.find("svg").attributes("aria-hidden")).toBe("true");
    expect(back.element.nextElementSibling).toBe(wrapper.find("h1").element);
  });

  it("steps back to the page that brought the reader here", () => {
    setRoutePath("/events/potluck");
    setRouteBack("/");
    const wrapper = mount(PageHeader, {
      props: { title: "Potluck", back: "Back" },
    });
    const click = new MouseEvent("click", { bubbles: true, cancelable: true });
    wrapper.find(".page-header-back").element.dispatchEvent(click);
    expect(click.defaultPrevented).toBe(true);
    expect(useRouter().back).toHaveBeenCalledOnce();
    expect(useRouter().push).not.toHaveBeenCalled();
  });

  it("goes to the page this one is under when no page brought the reader here", async () => {
    setRoutePath("/events/potluck");
    const wrapper = mount(PageHeader, {
      props: { title: "Potluck", back: "Back" },
    });
    await wrapper.find(".page-header-back").trigger("click");
    expect(useRouter().push).toHaveBeenCalledExactlyOnceWith("/events");
    expect(useRouter().back).not.toHaveBeenCalled();
  });

  it("leaves a click that opens the step back elsewhere to the browser", () => {
    setRoutePath("/events/potluck");
    setRouteBack("/");
    const wrapper = mount(PageHeader, {
      props: { title: "Potluck", back: "Back" },
    });
    const click = new MouseEvent("click", {
      bubbles: true,
      cancelable: true,
      ctrlKey: true,
    });
    wrapper.find(".page-header-back").element.dispatchEvent(click);
    expect(click.defaultPrevented).toBe(false);
    expect(useRouter().back).not.toHaveBeenCalled();
    expect(useRouter().push).not.toHaveBeenCalled();
  });
});
