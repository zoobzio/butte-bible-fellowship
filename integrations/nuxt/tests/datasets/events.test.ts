import { afterEach, describe, expect, it, vi } from "vitest";
import { buildSeriesDataset } from "@zoobzio/dataset";

import events from "#layers/bbf/datasets/events";

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("the events dataset", () => {
  it("holds each event the API lists with the address of its own page, which a calendar links it to", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => ({
        ok: true,
        json: async () => [
          { slug: "worship", title: "Worship", day: "sunday", start: "10:30" },
          {
            slug: "mens-breakfast",
            title: "Men’s Breakfast",
            date: "2026-01-20",
            start: "08:00",
          },
        ],
      })),
    );
    const bundle = await buildSeriesDataset(events);
    expect(bundle.config.link).toBe("url");
    expect(bundle.records.map((event) => [event.uid, event.url])).toEqual([
      ["worship", "/events/worship"],
      ["mens-breakfast", "/events/mens-breakfast"],
    ]);
  });
});
