import { afterEach, describe, expect, it, vi } from "vitest";

import { setRoutePath } from "#imports";
import PageStack from "#layers/bbf/app/components/PageStack.vue";
import { useDrawing, useDrawnPage, useLayout } from "~/composables/drawn";
import { HOME } from "#test/support/drawn";
import { withSetup } from "@bbf/nuxt/testing/mount";

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("useDrawnPage", () => {
  it("reads the page at the route's address, with what each block draws, in one request", async () => {
    const fetch = vi.fn(async () => HOME);
    vi.stubGlobal("$fetch", fetch);
    setRoutePath("/");
    const { data } = await useDrawnPage();
    expect(fetch).toHaveBeenCalledTimes(1);
    expect(fetch).toHaveBeenCalledWith("/api/web/page", {
      query: { path: "/" },
    });
    expect(data.value).toEqual(HOME);
  });

  it("reads the page a component names, whatever the route", async () => {
    const fetch = vi.fn(async () => ({ ...HOME, path: "/visit" }));
    vi.stubGlobal("$fetch", fetch);
    setRoutePath("/elsewhere");
    await useDrawnPage("/visit");
    expect(fetch).toHaveBeenCalledWith("/api/web/page", {
      query: { path: "/visit" },
    });
  });

  it("is nothing for a path no page is on the site at", async () => {
    vi.stubGlobal(
      "$fetch",
      vi.fn(async () => {
        throw Object.assign(new Error("404"), { status: 404 });
      }),
    );
    expect((await useDrawnPage()).data.value).toBeNull();
  });

  it("passes on what else goes wrong, and refuses what is no page", async () => {
    vi.stubGlobal(
      "$fetch",
      vi.fn(async () => {
        throw new Error("The server is away.");
      }),
    );
    await expect(useDrawnPage()).rejects.toThrow("The server is away.");
    vi.stubGlobal(
      "$fetch",
      vi.fn(async () => ({ title: "Home" })),
    );
    await expect(useDrawnPage()).rejects.toThrow();
  });
});

describe("useDrawing", () => {
  const draw = (page = HOME) => withSetup(() => useDrawing(page)).result;

  it("reads the page through its kind: its settings, and a blocks service over each of its parts", () => {
    const drawing = draw();
    expect(drawing).toMatchObject({ kind: "stack", config: {} });
    expect(drawing?.lists).toEqual(HOME.regions);
    expect(drawing?.regions.map((region) => region.name)).toEqual(["main"]);
  });

  it("starts each service with what the API answered its blocks with, and asks for nothing", async () => {
    const fetch = vi.fn();
    vi.stubGlobal("$fetch", fetch);
    const [main] = draw()!.regions;
    const { service } = main!;
    expect(service.id).toBe(`page-${HOME.id}-main`);
    expect(service.blocks).toEqual(HOME.regions.main);
    expect(service.entries).toEqual(HOME.entries.main);
    expect(service.initialized).toBe(true);
    expect(service.loading).toBe(false);
    await service.init();
    expect(fetch).not.toHaveBeenCalled();
  });

  it("holds no answers for a part the API sent none for", () => {
    const [main] = draw({ ...HOME, entries: {} })!.regions;
    expect(main!.service.entries).toEqual({});
  });

  it("is nothing for a page of a kind the site has none of", () => {
    expect(draw({ ...HOME, kind: "poster" })).toBeNull();
  });
});

describe("useLayout", () => {
  it("is the layout of the page's kind, and none for a kind with no layout or no drawing", () => {
    const drawing = withSetup(() => useDrawing(HOME)).result;
    expect(useLayout({ stack: PageStack }, drawing)).toBe(PageStack);
    expect(useLayout({}, drawing)).toBeNull();
    expect(useLayout({ stack: PageStack }, null)).toBeNull();
  });
});
