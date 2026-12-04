import { describe, expect, it } from "vitest";

import { toImageChange } from "~/utils/image";

const KEPT = "https://cdn.example.com/events/worship.jpg";

const image = () =>
  new File([new Uint8Array(8)], "worship.png", { type: "image/png" });

describe("toImageChange", () => {
  it("uploads an image picked, whether or not one is kept", () => {
    const file = image();
    for (const kept of [undefined, KEPT]) {
      expect(toImageChange(file, kept)).toEqual({ kind: "upload", file });
    }
  });

  it("removes the picture kept once the form holds none", () => {
    expect(toImageChange(undefined, KEPT)).toEqual({ kind: "remove" });
  });

  it("owes nothing for the picture kept, or for none where there is none", () => {
    expect(toImageChange(KEPT, KEPT)).toBeNull();
    expect(toImageChange(undefined, undefined)).toBeNull();
  });
});
