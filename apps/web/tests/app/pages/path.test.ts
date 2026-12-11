import { afterEach, describe, expect, it, vi } from "vitest";

import { setRoutePath, useHead } from "#imports";
import DrawnPage from "~/components/DrawnPage.vue";
import Page from "~/pages/[...path].vue";
import { HOME } from "#test/support/drawn";
import { mountSuspended } from "@bbf/nuxt/testing/mount";

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("a page of the site's tree", () => {
  it("draws the home page at the root, from the one read of it", async () => {
    const fetch = vi.fn(async () => HOME);
    vi.stubGlobal("$fetch", fetch);
    setRoutePath("/");
    const { wrapper, error } = await mountSuspended(Page);
    expect(error).toBeUndefined();
    expect(fetch).toHaveBeenCalledTimes(1);
    expect(fetch).toHaveBeenCalledWith("/api/web/page", {
      query: { path: "/" },
    });
    expect(wrapper.findComponent(DrawnPage).props("page")).toEqual(HOME);
  });

  it("draws the page at any address under it", async () => {
    const fetch = vi.fn(async () => ({ ...HOME, path: "/visit/parking" }));
    vi.stubGlobal("$fetch", fetch);
    setRoutePath("/visit/parking");
    await mountSuspended(Page);
    expect(fetch).toHaveBeenCalledWith("/api/web/page", {
      query: { path: "/visit/parking" },
    });
  });

  it("titles the document after the page, and describes it where the page is described", async () => {
    vi.stubGlobal(
      "$fetch",
      vi.fn(async () => HOME),
    );
    await mountSuspended(Page);
    expect(useHead.mock.calls[0]![0]()).toEqual({
      title: "Butte Bible Fellowship",
      meta: [{ name: "description", content: "A local church in Chico." }],
    });

    useHead.mockClear();
    vi.stubGlobal(
      "$fetch",
      vi.fn(async () => ({ ...HOME, description: null })),
    );
    await mountSuspended(Page);
    expect(useHead.mock.calls[0]![0]()).toEqual({
      title: "Butte Bible Fellowship",
      meta: [],
    });
  });

  it("titles a page under the home page after the page, then the church", async () => {
    vi.stubGlobal(
      "$fetch",
      vi.fn(async () => ({ ...HOME, path: "/about-us", title: "About Us" })),
    );
    setRoutePath("/about-us");
    useHead.mockClear();
    await mountSuspended(Page);
    expect(useHead.mock.calls[0]![0]().title).toBe(
      "About Us – Butte Bible Fellowship",
    );
  });

  it("throws a 404 when no page is on the site at the address", async () => {
    vi.stubGlobal(
      "$fetch",
      vi.fn(async () => {
        throw Object.assign(new Error("404"), { status: 404 });
      }),
    );
    setRoutePath("/nothing-here");
    const { wrapper, error } = await mountSuspended(Page);
    expect(error).toMatchObject({ statusCode: 404, message: "Page not found" });
    expect(wrapper.findComponent(DrawnPage).exists()).toBe(false);
  });
});
