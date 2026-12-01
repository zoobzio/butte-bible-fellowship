import { peopleViewBody, viewPath } from "@bbf/schema";
import { describe, expect, it } from "vitest";

import { toViewArguments } from "../../src/dao/view";

const ID = "0b1f4c4e-6f0a-4d0e-9a57-3f0c1c2d4e5f";

const USER = "6f1d2c3b-4a59-4e68-9f70-8a1b2c3d4e5f";

describe("toViewArguments", () => {
  it("is a save of a view: whose it is, the list and the id, the name and the payload", () => {
    const path = viewPath.parse({ surface: "people", id: ID });
    const body = peopleViewBody.parse({
      name: " Elders ",
      payload: { sorting: [{ id: "name", desc: true }] },
    });
    expect(toViewArguments(USER, path, body)).toEqual({
      user: USER,
      surface: "people",
      id: ID,
      name: "Elders",
      payload: body.payload,
    });
  });
});
