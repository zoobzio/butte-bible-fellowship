import { NetworkError, NotFoundError } from "openapi-press/error";
import { beforeEach, describe, expect, it, vi } from "vitest";

import {
  clearLoadingIndicator,
  setNuxtInstance,
  useLoadingIndicator,
} from "#imports";
import { useApi } from "~/composables/api";

const indicator = useLoadingIndicator();

describe("useApi", () => {
  beforeEach(() => {
    clearLoadingIndicator();
  });

  it("is the client of the church's API, each endpoint a call of it", async () => {
    const fetch = vi.fn(async () => ({ ok: true }));
    vi.stubGlobal("$fetch", fetch);
    const api = useApi();
    expect(await api.people.create({ body: { a: 1 } as never })).toEqual({
      ok: true,
    });
    expect(fetch).toHaveBeenCalledWith("/api/people", {
      method: "POST",
      body: { a: 1 },
    });
    await api.people.get(1);
    expect(fetch).toHaveBeenLastCalledWith("/api/people/1", {});
  });

  it("carries a file as the form of an upload", async () => {
    const fetch = vi.fn(
      async (_path: string, _request: { body: FormData }) => ({
        ok: true,
      }),
    );
    vi.stubGlobal("$fetch", fetch);
    const file = new File(["x"], "x.png", { type: "image/png" });
    await useApi().people.avatar.upload(1, { body: { file } });
    expect(fetch).toHaveBeenCalledWith("/api/people/1/avatar", {
      method: "PATCH",
      body: expect.any(FormData),
    });
    expect(fetch.mock.calls[0]![1].body.get("file")).toBe(file);
  });

  it("runs the loading indicator across the call", async () => {
    let resolve!: (value: unknown) => void;
    const fetch = vi.fn(() => new Promise((r) => (resolve = r)));
    vi.stubGlobal("$fetch", fetch);
    const pending = useApi().people.list();
    expect(indicator.start).toHaveBeenCalledTimes(1);
    await vi.waitFor(() => expect(fetch).toHaveBeenCalled());
    expect(indicator.finish).not.toHaveBeenCalled();
    resolve({ ok: true });
    await pending;
    expect(indicator.finish).toHaveBeenCalledWith();
  });

  it("finishes the indicator in error when the call fails, and throws what the client throws", async () => {
    vi.stubGlobal(
      "$fetch",
      vi.fn(async () => {
        throw new Error("nope");
      }),
    );
    await expect(useApi().people.list()).rejects.toBeInstanceOf(NetworkError);
    expect(indicator.start).toHaveBeenCalledTimes(1);
    expect(indicator.finish).toHaveBeenCalledTimes(1);
    expect(indicator.finish).toHaveBeenCalledWith({ error: true });

    vi.stubGlobal(
      "$fetch",
      vi.fn(async () => {
        throw { status: 404, data: { code: "person_not_found" } };
      }),
    );
    await expect(useApi().people.get(9)).rejects.toBeInstanceOf(NotFoundError);
    expect(indicator.finish).toHaveBeenLastCalledWith({ error: true });
  });

  it("runs without the indicator where no Nuxt instance is reachable", async () => {
    const fetch = vi.fn(async () => ({ ok: true }));
    vi.stubGlobal("$fetch", fetch);
    setNuxtInstance(false);
    expect(await useApi().people.list()).toEqual({ ok: true });
    expect(indicator.start).not.toHaveBeenCalled();
    expect(indicator.finish).not.toHaveBeenCalled();
    setNuxtInstance(true);
    await useApi().people.list();
    expect(indicator.start).toHaveBeenCalledTimes(1);
    expect(indicator.finish).toHaveBeenCalledTimes(1);
  });
});
