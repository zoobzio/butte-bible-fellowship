import { describe, expect, it, vi } from "vitest";

import { CONNECT_PAGE } from "#test/support/records";
import { useConnectRecord } from "~/composables/site/record";

describe("useConnectRecord", () => {
  it("reads the connect page from the admin's API, which has one", async () => {
    const fetch = vi.fn(async () => CONNECT_PAGE);
    vi.stubGlobal("$fetch", fetch);
    expect((await useConnectRecord()).data.value).toEqual(CONNECT_PAGE);
    expect(fetch).toHaveBeenCalledWith("/api/site/connect", {});
  });

  it("reads nothing when the page's row is missing", async () => {
    vi.stubGlobal(
      "$fetch",
      vi.fn(async () => {
        throw Object.assign(new Error("404"), { status: 404 });
      }),
    );
    expect((await useConnectRecord()).data.value).toBeNull();
  });

  it("passes on what else goes wrong, and refuses what is not the page", async () => {
    vi.stubGlobal(
      "$fetch",
      vi.fn(async () => {
        throw new Error("The server is away.");
      }),
    );
    await expect(useConnectRecord()).rejects.toThrow("The server is away.");
    vi.stubGlobal(
      "$fetch",
      vi.fn(async () => ({ updatedAt: CONNECT_PAGE.updatedAt })),
    );
    await expect(useConnectRecord()).rejects.toThrow();
  });
});
