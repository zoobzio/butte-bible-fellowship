import type { ViewRecord } from "@bbf/schema/types";

import { describe, expect, it, vi } from "vitest";
import { flushPromises, mount } from "@vue/test-utils";

import { pageViewBody } from "@bbf/schema";
import { Dialog, Explorer, NuxtPage, Views } from "#components";
import { navigateTo, setRoutePath, useRouter } from "#imports";
import Select from "@zoobzio/vue/components/select.vue";
import ContentBody from "~/components/ContentBody.vue";
import PageEditor from "~/components/PageEditor.vue";
import PageHeader from "#layers/bbf/app/components/PageHeader.vue";
import SitePage from "~/components/SitePage.vue";
import SiteHeader from "~/components/SiteHeader.vue";
import ConnectPage from "~/pages/pages/connect.vue";
import Connect from "~/pages/pages/connect/content.vue";
import Index from "~/pages/pages/index.vue";
import {
  ABOUT_ENTRY,
  BRANCHES,
  EVENTS_ENTRY,
  HOME_ENTRY,
  SITE_TREE,
} from "#test/support/pages";
import { CONNECT_PAGE } from "#test/support/records";
import { head } from "#test/support/head";
import { mountSuspended } from "@bbf/nuxt/testing/mount";

const missing = () =>
  vi.fn(async () => {
    throw Object.assign(new Error("404"), { status: 404 });
  });

type Request = { method?: string; body?: Record<string, unknown> };

const ID = "0b1f4c4e-6f0a-4d0e-9a57-3f0c1c2d4e5f";

/** A view whoever is signed in saved: the drafts, by title, About Us open too. */
const DRAFTS: ViewRecord = {
  id: ID,
  surface: "pages",
  name: "Drafts",
  payload: {
    sortField: "title",
    sortDirection: "desc",
    clauses: [{ kind: "filter", key: "status", op: "is", value: "draft" }],
    interval: 0,
    expanded: ["about"],
  },
  createdAt: "2026-10-17T18:00:00.000Z",
  updatedAt: "2026-10-18T09:30:00.000Z",
};

/**
 * The site's page in the admin, over an API that answers each search with
 * its branch, holds the views given as whoever is signed in has saved
 * them, and answers with the tree of the pages, whole.
 */
const visitSite = async (saved: ViewRecord[] = []) => {
  const fetch = vi.fn(async (url: string, request: Request = {}) => {
    if (url.startsWith("/api/views/")) return saved;
    if (url === "/api/pages") return SITE_TREE;
    return BRANCHES[String(request.body?.path ?? "/")] ?? null;
  });
  vi.stubGlobal("$fetch", fetch);
  const { wrapper, error } = await mountSuspended(Index);
  expect(error).toBeUndefined();
  return { wrapper, fetch };
};

describe("site page", () => {
  it("makes the title of each page the link to its editor, and goes nowhere from a row picked, a page's or a folder's", async () => {
    const { wrapper } = await visitSite();
    const explorer = wrapper.findComponent(Explorer);
    const links = explorer.findAll(".f-tree-item > a.f-anchor");
    expect(links.map((link) => [link.text(), link.attributes("href")])).toEqual(
      [
        ["Home", `/pages/${HOME_ENTRY.id}`],
        ["About Us", `/pages/${ABOUT_ENTRY.id}`],
        ["Events", `/pages/${EVENTS_ENTRY.id}`],
      ],
    );
    expect(explorer.find('.f-tree-item[data-kind="folder"] > a').exists()).toBe(
      false,
    );
    expect(explorer.find(".f-explorer-node-actions").exists()).toBe(false);
    explorer.vm.$emit("select", { kind: "folder", key: "about" });
    explorer.vm.$emit("select", { kind: "file", row: { id: "abc" } });
    expect(navigateTo).not.toHaveBeenCalled();
  });

  it("heads the pages of the site with the way to a new page, no way back and no tabs", async () => {
    const { wrapper } = await visitSite();
    expect(wrapper.findComponent(PageHeader).props()).toMatchObject({
      title: "Pages",
      description:
        "The pages of the site, as a tree. Search, filter and sort to find one.",
      back: undefined,
      action: "New page",
      tabs: undefined,
    });
    expect(wrapper.find(".page-header-tabs").exists()).toBe(false);
    expect(head()).toEqual({ title: "Pages" });
  });

  it("explores the pages as a tree under the header: a folder for each page that holds others, then the home page beside the pages under it", async () => {
    const { wrapper, fetch } = await visitSite();
    const tree = wrapper.find(
      "header.page-header + .f-views + section.site-tree",
    );
    expect(tree.attributes("aria-label")).toBe("Pages");
    const explorer = tree.findComponent(Explorer);
    expect(explorer.exists()).toBe(true);
    expect(
      explorer
        .findAll(".f-tree-item")
        .map((row) => [
          row.attributes("data-kind"),
          row.find(":scope > .f-span, :scope > .f-anchor").text(),
        ]),
    ).toEqual([
      ["folder", "about"],
      ["file", "Home"],
      ["file", "About Us"],
      ["file", "Events"],
    ]);
    expect(
      fetch.mock.calls.map(([url, request]) => [url, request.body]),
    ).toEqual([
      // The views load first, so the tree's first fetch reads the open one.
      ["/api/views/pages", undefined],
      // The top is read once: no folder of it starts open.
      ["/api/pages/search", { path: "/" }],
      // The tree whole, for the parent of a new page to be picked from.
      ["/api/pages", undefined],
    ]);
  });

  it("shows of each page its slug, its status, its kind, whether a menu lists it and when it was written", async () => {
    const { wrapper } = await visitSite();
    const events = wrapper
      .findAll(".f-tree-item")
      .find((row) => row.findAll(":scope > .f-anchor")[0]?.text() === "Events");
    expect(
      events
        ?.findAll(".f-explorer-cell")
        .map((cell) => [cell.attributes("data-column"), cell.text()]),
    ).toMatchObject([
      ["slug", "events"],
      ["status", "draft"],
      ["kind", "stack"],
      ["nav", expect.any(String)],
      ["updatedAt", expect.stringContaining("2026")],
    ]);
  });

  it("draws nothing under the tree: no cards of the site's own pages", async () => {
    const { wrapper } = await visitSite();
    expect(wrapper.find(".site-cards").exists()).toBe(false);
  });
});

describe("new page dialog", () => {
  type Visited = Awaited<ReturnType<typeof visitSite>>["wrapper"];

  /** The page's own dialog, the new page's: the views have theirs too. */
  const adding = (wrapper: Visited) =>
    wrapper
      .findAllComponents(Dialog)
      .find((dialog) => dialog.props("title") === "New page")!;

  /** The control of the page a new one is made under. */
  const parent = (editor: ReturnType<Visited["findComponent"]>) =>
    editor
      .findAllComponents(Select)
      .find((control) => control.find("#page-parentId").exists())!;

  const open = async () => {
    const visited = await visitSite();
    await visited.wrapper.find("button.page-header-action").trigger("click");
    await flushPromises();
    return visited;
  };

  /** The new page as the API answers with it, once made. */
  const STORY = {
    id: "5a1c3d2e-8b7f-4c6d-9e0a-1b2c3d4e5f60",
    parentId: ABOUT_ENTRY.id,
    slug: "our-story",
    position: 1,
    path: "/about/our-story",
    title: "Our Story",
    description: null,
    nav: false,
    status: "draft",
    kind: "stack",
    config: {},
    regions: {},
    revision: 1,
  };

  it("stays shut until a new page is asked for", async () => {
    const { wrapper } = await visitSite();
    expect(adding(wrapper).props("open")).toBe(false);
    expect(wrapper.findComponent(PageEditor).exists()).toBe(false);
    expect(document.body.querySelector(".f-dialog-content")).toBeNull();
  });

  it("opens the form over the tree, named and described, the home page picked to hold the new one", async () => {
    const { wrapper } = await open();
    const dialog = adding(wrapper);
    expect(dialog.props()).toMatchObject({
      open: true,
      title: "New page",
      description: "You can build the page and publish it after saving.",
    });
    const editor = dialog.findComponent(PageEditor);
    expect((editor.find("#page-title").element as HTMLInputElement).value).toBe(
      "",
    );
    // The home page stands picked, and every page of the tree is on offer.
    expect(editor.find("#page-parentId").text()).toBe("Home (/)");
    expect(
      parent(editor)
        .props("options")
        .map((option: { label: string }) => option.label),
    ).toEqual([
      "Home (/)",
      "About Us (/about)",
      "Our Staff (/about/staff)",
      "Events (/events)",
    ]);
    expect(wrapper.findComponent(Explorer).exists()).toBe(true);
  });

  it("shuts from its corner, and opens blank the next time", async () => {
    const { wrapper } = await open();
    const editor = adding(wrapper).findComponent(PageEditor);
    await editor.find("#page-title").setValue("Our Story");
    // The dialog is drawn on the body, outside the page's own element.
    const close = document.body.querySelector<HTMLButtonElement>(
      ".f-dialog-content .pages-new-close",
    )!;
    expect(close.getAttribute("aria-label")).toBe("Cancel");
    close.click();
    await flushPromises();
    expect(adding(wrapper).props("open")).toBe(false);
    expect(wrapper.findComponent(PageEditor).exists()).toBe(false);
    await wrapper.find("button.page-header-action").trigger("click");
    await flushPromises();
    const title = wrapper.findComponent(PageEditor).find("#page-title");
    expect((title.element as HTMLInputElement).value).toBe("");
  });

  it("makes the page under the one picked, a draft with nothing on it, and leads on to its page", async () => {
    const { wrapper } = await open();
    const fetch = vi.fn(async () => STORY);
    vi.stubGlobal("$fetch", fetch);
    const editor = adding(wrapper).findComponent(PageEditor);
    await editor.find("#page-title").setValue(" Our Story ");
    await editor.find("#page-slug").setValue("our-story");
    parent(editor).vm.$emit("update:modelValue", {
      value: ABOUT_ENTRY.id,
      label: ABOUT_ENTRY.title,
    });
    await editor.find("form").trigger("submit");
    await vi.waitFor(() =>
      expect(useRouter().push).toHaveBeenCalledWith(`/pages/${STORY.id}`),
    );
    // The service makes the page, then reads the tree again to place it.
    expect(fetch.mock.calls.map(([url]) => url)).toEqual([
      "/api/pages",
      "/api/pages",
    ]);
    expect(fetch).toHaveBeenNthCalledWith(1, "/api/pages", {
      method: "POST",
      body: expect.objectContaining({
        parentId: ABOUT_ENTRY.id,
        slug: "our-story",
        title: "Our Story",
        description: null,
        kind: "stack",
      }),
    });
  });

  it("asks for nothing while the slug is no slug, and says what the API refused", async () => {
    const { wrapper } = await open();
    const fetch = vi.fn(async () => {
      throw Object.assign(new Error("409"), {
        status: 409,
        data: { detail: "A page beside it has that slug." },
      });
    });
    vi.stubGlobal("$fetch", fetch);
    const editor = adding(wrapper).findComponent(PageEditor);
    await editor.find("#page-title").setValue("Our Story");
    await editor.find("#page-slug").setValue("Our Story");
    await editor.find("form").trigger("submit");
    await flushPromises();
    expect(fetch).not.toHaveBeenCalled();

    await editor.find("#page-slug").setValue("our-story");
    await editor.find("form").trigger("submit");
    await vi.waitFor(() =>
      expect(editor.find(".record-form-error").exists()).toBe(true),
    );
    expect(useRouter().push).not.toHaveBeenCalled();
    expect(adding(wrapper).props("open")).toBe(true);
  });
});

describe("site views", () => {
  type Visited = Awaited<ReturnType<typeof visitSite>>["wrapper"];

  const services = (wrapper: Visited) => ({
    views: wrapper.findComponent(Views).props("service"),
    explorer: wrapper.findComponent(Explorer).props("service"),
  });

  /** The searches of the pages the API was asked for, the views' left out. */
  const searches = (fetch: Awaited<ReturnType<typeof visitSite>>["fetch"]) =>
    fetch.mock.calls
      .filter(([url]) => url === "/api/pages/search")
      .map(([, request]) => request?.body);

  it("opens on the admin's own view, the tree as it starts, with nothing edited", async () => {
    const { wrapper } = await visitSite();
    const { views, explorer } = services(wrapper);
    expect(views.id).toBe("pages");
    expect(views.initialized).toBe(true);
    expect(views.views).toMatchObject([
      { id: "all", name: "admin.pages.allView", origin: "system" },
    ]);
    expect(views.active).toBe("all");
    expect(views.current.payload).toEqual(explorer.snapshot());
    expect(views.drifted).toBe(false);
    expect(wrapper.findAll(".f-views-tabs .f-tabs-trigger")).toHaveLength(1);
  });

  it("lists the views whoever is signed in has saved after it, and puts one picked in place: its sort, its search and the pages it holds open", async () => {
    const { wrapper, fetch } = await visitSite([DRAFTS]);
    const { views, explorer } = services(wrapper);
    expect(views.views).toMatchObject([
      { id: "all", origin: "system" },
      { id: ID, name: "Drafts", origin: "user" },
    ]);
    expect(views.stale).toEqual([]);

    fetch.mockClear();
    expect(await views.select(ID)).toBe(true);
    await flushPromises();
    expect(views.active).toBe(ID);
    expect(explorer.snapshot()).toEqual(DRAFTS.payload);
    const search = {
      filters: [{ field: "status", operator: "is", value: "draft" }],
      sort: { field: "title", direction: "desc" },
    };
    expect(searches(fetch)).toEqual(
      expect.arrayContaining([
        { path: "/", ...search },
        { path: "/about", ...search },
      ]),
    );
    expect(views.drifted).toBe(false);
  });

  it("marks the open view as edited once the tree is searched, sorted or a page of it opened", async () => {
    const { wrapper } = await visitSite();
    const { views, explorer } = services(wrapper);
    expect(views.drifted).toBe(false);
    explorer.query.add({ kind: "literal", key: "text", value: "staff" });
    await flushPromises();
    expect(views.drifted).toBe(true);
    expect(wrapper.find(".f-views").classes()).toContain("f-views-drifted");
  });

  it("saves a view under the pages' own name, as the API takes it", async () => {
    const { wrapper, fetch } = await visitSite();
    const { views, explorer } = services(wrapper);
    explorer.query.add({ kind: "filter", key: "kind", value: "stack" });
    await flushPromises();
    const view = await views.saveAs("Stacks");
    const [path, request] = fetch.mock.calls.at(-1)!;
    expect(path).toBe(`/api/views/pages/${view.id}`);
    expect(request).toMatchObject({
      method: "PUT",
      body: { name: "Stacks", payload: explorer.snapshot() },
    });
    expect(
      pageViewBody.safeParse((request as { body: unknown }).body).success,
    ).toBe(true);
  });

  it("sets aside a saved view the pages' schema would refuse", async () => {
    const stale = {
      ...DRAFTS,
      payload: { clauses: [{ kind: "filter", key: "body", value: "x" }] },
    };
    const { wrapper } = await visitSite([stale]);
    const { views } = services(wrapper);
    expect(views.views.map((view: { id: string }) => view.id)).toEqual(["all"]);
    expect(views.stale).toHaveLength(1);
  });
});

describe("a page of the site", () => {
  const PAGES = [["/pages/connect", ConnectPage, "Connect"]] as const;

  it("is headed by its own name, over the way back to the list", () => {
    for (const [path, Page, title] of PAGES) {
      setRoutePath(`${path}/content`);
      const wrapper = mount(Page);
      expect(wrapper.findComponent(PageHeader).props(), path).toMatchObject({
        title,
        back: { label: "Pages", to: "/pages", icon: "chevron-left" },
        action: undefined,
      });
      expect(head(), path).toEqual({ title });
    }
  });

  it("offers Content as its first tab, and its only one yet, lit while it is read", () => {
    for (const [path, Page] of PAGES) {
      setRoutePath(`${path}/content`);
      const wrapper = mount(Page);
      expect(wrapper.findComponent(PageHeader).props("tabs"), path).toEqual([
        { label: "Content", to: `${path}/content` },
      ]);
      expect(
        wrapper
          .findAll(".page-header-tabs .f-tabs-trigger")
          .map((tab) => [
            tab.element.tagName,
            tab.text(),
            tab.attributes("href"),
            tab.attributes("data-state"),
          ]),
        path,
      ).toEqual([["A", "Content", `${path}/content`, "active"]]);
    }
  });

  it("draws the tab's page under the header, asks nothing of the API itself, and hands the tab nothing", () => {
    const fetch = vi.fn();
    vi.stubGlobal("$fetch", fetch);
    for (const [path, Page] of PAGES) {
      setRoutePath(`${path}/content`);
      const wrapper = mount(Page);
      expect(wrapper.findComponent(SiteHeader).exists(), path).toBe(true);
      expect(
        wrapper.find("header.page-header + .nuxt-page").exists(),
        path,
      ).toBe(true);
      expect(wrapper.findComponent(NuxtPage).props("record")).toBeUndefined();
    }
    expect(fetch).not.toHaveBeenCalled();
  });
});

describe("connect page's content tab", () => {
  it("reads the connect page and edits it the same way: how to reach the church in its metadata, beside what is written", async () => {
    const fetch = vi.fn(async () => CONNECT_PAGE);
    vi.stubGlobal("$fetch", fetch);
    const { wrapper, error } = await mountSuspended(Connect);
    expect(error).toBeUndefined();
    expect(fetch).toHaveBeenCalledTimes(1);
    expect(fetch).toHaveBeenCalledWith("/api/site/connect", {});
    const page = wrapper.findComponent(SitePage);
    expect(page.props()).toMatchObject({
      record: CONNECT_PAGE,
      address: { site: "connect" },
    });
    expect(page.props("editor").form.id).toBe("connect");
    expect(
      (wrapper.find("#connect-address").element as HTMLInputElement).value,
    ).toBe("2255 Pillsbury Road, Chico, California 95926");
    expect(
      (wrapper.find("#connect-hours").element as HTMLTextAreaElement).value,
    ).toBe("Tuesday–Thursday: 9am–4pm\nFriday: 9am–noon");
    expect(wrapper.findComponent(ContentBody).props("address")).toEqual({
      site: "connect",
    });
    expect(wrapper.find(".image-field").exists()).toBe(false);
  });

  it("throws a 404 should the page's row be missing", async () => {
    vi.stubGlobal("$fetch", missing());
    const { wrapper, error } = await mountSuspended(Connect);
    expect(error).toMatchObject({
      statusCode: 404,
      message: "Page not found",
    });
    expect(wrapper.findComponent(SitePage).exists()).toBe(false);
  });
});
