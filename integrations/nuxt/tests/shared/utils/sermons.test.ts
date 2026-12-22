import { describe, expect, it } from "vitest";

import { thumbnail, toPreached, watch } from "#layers/bbf/shared/utils/sermons";

describe("watch", () => {
  it("is where YouTube plays a recording, by its id", () => {
    expect(watch("a_b-c123456")).toBe(
      "https://www.youtube.com/watch?v=a_b-c123456",
    );
  });
});

describe("thumbnail", () => {
  it("is a sermon's own picture, or else the frame of its recording, or nothing", () => {
    expect(
      thumbnail({ image: "https://example.com/grace.jpg", video: "abc" }),
    ).toBe("https://example.com/grace.jpg");
    expect(thumbnail({ video: "abc" })).toBe(
      "https://i.ytimg.com/vi/abc/mqdefault.jpg",
    );
    expect(thumbnail({ video: "abc" }, "hqdefault")).toBe(
      "https://i.ytimg.com/vi/abc/hqdefault.jpg",
    );
    expect(thumbnail({})).toBeUndefined();
  });
});

describe("toPreached", () => {
  it("writes the day as the locale does, the same day whatever the time zone", () => {
    expect(toPreached("2026-10-04", "en-US")).toBe("October 4, 2026");
    expect(toPreached("2026-01-01", "en-US")).toBe("January 1, 2026");
    expect(toPreached("2026-10-04", "es")).toBe("4 de octubre de 2026");
  });
});
