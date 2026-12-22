import { afterEach, describe, expect, it, vi } from "vitest";

import { setRoutePath } from "#imports";
import { usePublishedPage } from "~/composables/drawn";
import { HOME } from "#test/support/drawn";

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("usePublishedPage", () => {
  it("reads the page that is on the site at the route's address", async () => {
    const fetch = vi.fn(async () => HOME);
    vi.stubGlobal("$fetch", fetch);
    setRoutePath("/");
    const { data } = await usePublishedPage();
    expect(fetch).toHaveBeenCalledTimes(1);
    expect(fetch).toHaveBeenCalledWith("/api/published/page", {
      query: { path: "/" },
    });
    expect(data.value).toEqual(HOME);
  });

  it("reads the page a component names, whatever the route", async () => {
    const fetch = vi.fn(async () => ({ ...HOME, path: "/visit" }));
    vi.stubGlobal("$fetch", fetch);
    setRoutePath("/elsewhere");
    await usePublishedPage("/visit");
    expect(fetch).toHaveBeenCalledWith("/api/published/page", {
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
    expect((await usePublishedPage()).data.value).toBeNull();
  });

  it("passes on what else goes wrong", async () => {
    vi.stubGlobal(
      "$fetch",
      vi.fn(async () => {
        throw new Error("The server is away.");
      }),
    );
    await expect(usePublishedPage()).rejects.toThrow("The server is away.");
  });
});
