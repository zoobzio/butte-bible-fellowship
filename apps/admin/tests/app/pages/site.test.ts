import type { ViewRecord } from "@bbf/schema/types";

import { describe, expect, it, vi } from "vitest";
import { flushPromises, mount } from "@vue/test-utils";

import { pageViewBody } from "@bbf/schema";
import { Explorer, NuxtPage, Views } from "#components";
import { setRoutePath } from "#imports";
import ContentBody from "~/components/ContentBody.vue";
import PageHeader from "~/components/PageHeader.vue";
import SiteEditor from "~/components/SiteEditor.vue";
import SitePage from "~/components/SitePage.vue";
import SiteHeader from "~/components/SiteHeader.vue";
import AboutPage from "~/pages/site/about-us.vue";
import About from "~/pages/site/about-us/content.vue";
import ConnectPage from "~/pages/site/connect.vue";
import Connect from "~/pages/site/connect/content.vue";
import HomePage from "~/pages/site/home.vue";
import Home from "~/pages/site/home/content.vue";
import Index from "~/pages/site/index.vue";
import { BRANCHES } from "#test/support/pages";
import { ABOUT_PAGE, CONNECT_PAGE, HOME_PAGE } from "#test/support/records";
import { head } from "#test/support/head";
import { mountSuspended } from "@bbf/nuxt/testing/mount";

const missing = () =>
  vi.fn(async () => {
    throw Object.assign(new Error("404"), { status: 404 });
  });

type Request = { method?: string; body?: { path?: string } };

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
    expanded: ["%2F", "%2F/about"],
  },
  createdAt: "2026-10-17T18:00:00.000Z",
  updatedAt: "2026-10-18T09:30:00.000Z",
};

/**
 * The site's page in the admin, over an API that answers each search with
 * its branch, and holds the views given as whoever is signed in has saved
 * them.
 */
const visitSite = async (saved: ViewRecord[] = []) => {
  const fetch = vi.fn(async (url: string, request: Request = {}) => {
    if (url.startsWith("/api/views/")) return saved;
    return BRANCHES[request.body?.path ?? "/"] ?? null;
  });
  vi.stubGlobal("$fetch", fetch);
  const { wrapper, error } = await mountSuspended(Index);
  expect(error).toBeUndefined();
  return { wrapper, fetch };
};

describe("site page", () => {
  it("heads the pages of the site, with no way back, no tabs and nothing to add", async () => {
    const { wrapper } = await visitSite();
    expect(wrapper.findComponent(PageHeader).props()).toMatchObject({
      title: "Site",
      description:
        "The pages of the site, as a tree. Search, filter and sort to find one.",
      back: undefined,
      action: undefined,
      tabs: undefined,
    });
    expect(wrapper.find(".page-header-actions").exists()).toBe(false);
    expect(wrapper.find(".page-header-tabs").exists()).toBe(false);
    expect(head()).toEqual({ title: "Site" });
  });

  it("explores the pages as a tree under the header: the home page open onto those under it", async () => {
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
          row.find(".f-span").text(),
        ]),
    ).toEqual([
      ["folder", "Home"],
      ["folder", "About Us"],
      ["file", "Events"],
    ]);
    expect(
      fetch.mock.calls.map(([url, request]) => [url, request.body]),
    ).toEqual([
      // The views load first, so the tree's first fetch reads the open one.
      ["/api/views/pages", undefined],
      ["/api/pages/search", { path: "/" }],
      ["/api/pages/search", { path: "/" }],
    ]);
  });

  it("shows of each page its slug, its status, its kind, whether a menu lists it and when it was written", async () => {
    const { wrapper } = await visitSite();
    const events = wrapper
      .findAll(".f-tree-item")
      .find((row) => row.find(".f-span").text() === "Events");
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
    expect(wrapper.find("section.site-tree ~ *").exists()).toBe(false);
    expect(wrapper.find(".site-cards").exists()).toBe(false);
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
  const PAGES = [
    ["/site/home", HomePage, "Home"],
    ["/site/about-us", AboutPage, "About Us"],
    ["/site/connect", ConnectPage, "Connect"],
  ] as const;

  it("is headed by its own name, over the way back to the list", () => {
    for (const [path, Page, title] of PAGES) {
      setRoutePath(`${path}/content`);
      const wrapper = mount(Page);
      expect(wrapper.findComponent(PageHeader).props(), path).toMatchObject({
        title,
        back: { label: "Site", to: "/site", icon: "chevron-left" },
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

describe("home page's content tab", () => {
  it("reads the home page and edits it as a page of the content is: its metadata, its outline and what is written on it, with its hero's picture over them", async () => {
    const fetch = vi.fn(async () => HOME_PAGE);
    vi.stubGlobal("$fetch", fetch);
    const { wrapper, error } = await mountSuspended(Home);
    expect(error).toBeUndefined();
    expect(fetch).toHaveBeenCalledTimes(1);
    expect(fetch).toHaveBeenCalledWith("/api/site/home", {});
    const page = wrapper.findComponent(SitePage);
    expect(page.props()).toMatchObject({
      record: HOME_PAGE,
      address: { site: "home" },
    });
    expect(page.props("editor").form.id).toBe("home");
    expect(wrapper.findComponent(SiteEditor).exists()).toBe(true);
    expect(wrapper.findComponent(ContentBody).props("address")).toEqual({
      site: "home",
    });
    expect(
      (wrapper.find("#home-heroHeading").element as HTMLInputElement).value,
    ).toBe("Discover God’s **Love, Grace & Truth**");
    expect(
      wrapper.find(".site-page-side > .site-editor .image-field").exists(),
    ).toBe(true);
    expect(wrapper.find(".content-body").text()).toContain(
      "Has served since 2010.",
    );
    // The page around the tab heads it: the tab draws no header of its own.
    expect(wrapper.findComponent(PageHeader).exists()).toBe(false);
  });

  it("throws a 404 should the page's row be missing", async () => {
    vi.stubGlobal("$fetch", missing());
    const { wrapper, error } = await mountSuspended(Home);
    expect(error).toMatchObject({
      statusCode: 404,
      message: "Page not found",
    });
    expect(wrapper.findComponent(SitePage).exists()).toBe(false);
  });
});

describe("About Us's content tab", () => {
  it("reads About Us and edits it the same way: a title, a description and what is written, and no picture", async () => {
    const fetch = vi.fn(async () => ABOUT_PAGE);
    vi.stubGlobal("$fetch", fetch);
    const { wrapper, error } = await mountSuspended(About);
    expect(error).toBeUndefined();
    expect(fetch).toHaveBeenCalledWith("/api/site/about", {});
    const page = wrapper.findComponent(SitePage);
    expect(page.props()).toMatchObject({
      record: ABOUT_PAGE,
      address: { site: "about" },
    });
    expect(page.props("editor").form.id).toBe("about");
    expect(
      (wrapper.find("#about-title").element as HTMLInputElement).value,
    ).toBe("About Us");
    expect(wrapper.find("#about-heroHeading").exists()).toBe(false);
    expect(wrapper.find(".image-field").exists()).toBe(false);
  });

  it("throws a 404 should the page's row be missing", async () => {
    vi.stubGlobal("$fetch", missing());
    const { wrapper, error } = await mountSuspended(About);
    expect(error).toMatchObject({ statusCode: 404 });
    expect(wrapper.findComponent(SitePage).exists()).toBe(false);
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
