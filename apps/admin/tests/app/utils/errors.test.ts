import { personBody } from "@bbf/schema";
import { errorFromException, errorFromResponse } from "openapi-press/error";
import { describe, expect, it } from "vitest";

import { failure, isNotFound } from "~/utils/errors";

/** What the client throws for a problem the API answered with. */
const refused = (status: number, problem: Record<string, unknown> = {}) =>
  errorFromResponse(
    "get",
    "/people/{id}",
    new Response(null, { status }),
    problem,
  );

describe("isNotFound", () => {
  it("knows an answer of the API that what was asked for is not there", () => {
    expect(isNotFound(refused(404))).toBe(true);
    expect(isNotFound(refused(500))).toBe(false);
    expect(isNotFound(refused(409))).toBe(false);
  });

  it("is not taken in by what only looks like one", () => {
    expect(isNotFound({ status: 404 })).toBe(false);
    expect(isNotFound(new Error("x"))).toBe(false);
    expect(isNotFound(null)).toBe(false);
  });
});

describe("failure", () => {
  it("says each issue of a body the schema refused, with its field", () => {
    const { error } = personBody.safeParse({ name: "Jane", email: "x" });
    const said = failure(error);
    expect(said).toContain("email:");
    expect(said).toContain("role:");
  });

  it("says an issue with no field as it is", () => {
    expect(failure({ issues: [{ path: [], message: "one of the two" }] })).toBe(
      "one of the two",
    );
  });

  it("says the faults the API found in the input, each where it lies", () => {
    expect(
      failure(
        refused(400, {
          code: "invalid_input",
          detail: "the input is invalid",
          errors: [
            { in: "body", pointer: "#/email", detail: "Invalid email address" },
            { in: "body", pointer: "#/hero/heading", detail: "Too long" },
            { in: "body", pointer: "#", detail: "One of the two" },
          ],
        }),
      ),
    ).toBe(
      "email: Invalid email address. hero.heading: Too long. One of the two",
    );
  });

  it("says what the API's problem says, when it says something", () => {
    expect(
      failure(
        refused(404, { code: "person_not_found", detail: "Person not found" }),
      ),
    ).toBe("Person not found");
  });

  it("says nothing for an answer with no problem to read, whatever its status says", () => {
    expect(
      failure(
        errorFromResponse(
          "get",
          "/people",
          new Response(null, { status: 502, statusText: "Bad Gateway" }),
          undefined,
        ),
      ),
    ).toBeUndefined();
    expect(failure(refused(500, { title: "Internal Server Error" }))).toBe(
      undefined,
    );
  });

  it("says what a request that got no answer failed with", () => {
    expect(
      failure(errorFromException("get", "/people", new Error("offline"))),
    ).toBe("offline");
  });

  it("says what an error says, or that something went wrong", () => {
    expect(failure(new Error("database unavailable"))).toBe(
      "database unavailable",
    );
    const silent = new Error("silent");
    silent.message = "";
    expect(failure(silent)).toBeUndefined();
    expect(failure("?")).toBeUndefined();
    expect(failure(undefined)).toBeUndefined();
  });
});
