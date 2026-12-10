import { describe, expect, it } from "vitest";

import { toFileShown, toFileSize } from "~/utils/files";

describe("toFileShown", () => {
  it("shows an image, a recording and a PDF each as what it is", () => {
    expect(toFileShown("image/png")).toBe("image");
    expect(toFileShown("image/svg+xml")).toBe("image");
    expect(toFileShown("audio/mpeg")).toBe("audio");
    expect(toFileShown("video/mp4")).toBe("video");
    expect(toFileShown("application/pdf")).toBe("pdf");
  });

  it("shows nothing of any other kind", () => {
    for (const mime of [
      "application/zip",
      "text/html",
      "application/octet-stream",
      "application/vnd.bbf.article+json",
    ]) {
      expect(toFileShown(mime), mime).toBeNull();
    }
  });
});

describe("toFileSize", () => {
  it("reads a size in the largest unit it fills, 1024 at a time", () => {
    expect(toFileSize(0)).toEqual({ value: 0, unit: "byte" });
    expect(toFileSize(1023)).toEqual({ value: 1023, unit: "byte" });
    expect(toFileSize(1536)).toEqual({ value: 1.5, unit: "kilobyte" });
    expect(toFileSize(3 * 1024 * 1024)).toEqual({ value: 3, unit: "megabyte" });
  });

  it("stops at the largest unit there is", () => {
    expect(toFileSize(1024 ** 5)).toEqual({ value: 1024, unit: "terabyte" });
  });
});
