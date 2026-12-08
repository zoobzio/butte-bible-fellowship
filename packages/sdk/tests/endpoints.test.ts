// The client against the document it is typed from: every endpoint of the
// API is in the SDK once, and each behaves as its kind does. The endpoints
// are read off a client, each call carrying the method and the path it was
// declared with.
import document from "@bbf/operations/openapi.json" with { type: "json" };
import { describe, expect, it, vi } from "vitest";

import { FORM, createSdk } from "../src/index";

const BASE = "https://bbf.test/api";

const METHODS = new Set(["get", "put", "post", "delete", "patch"]);

interface Endpoint {
  /** Where the call is in the client: `people.avatar.upload`. */
  name: string;
  method: string;
  path: string;
  call: (...args: unknown[]) => Promise<unknown>;
}

const endpoints = (branch: object, prefix = ""): Endpoint[] =>
  Object.entries(branch).flatMap(([key, value]) =>
    typeof value === "function"
      ? [{ ...value.meta, name: `${prefix}${key}`, call: value }]
      : endpoints(value, `${prefix}${key}.`),
  );

/** A client over a `fetch` of the tests, and what it was asked. */
const make = (answer: () => Response) => {
  const requests: Request[] = [];
  const fetch = vi.fn(async (request: Request) => {
    requests.push(request.clone());
    return answer();
  });
  const sdk = createSdk({
    baseUrl: BASE,
    fetch: fetch as unknown as typeof globalThis.fetch,
  });
  return { declared: endpoints(sdk), requests };
};

/** Calls an endpoint with a value for each parameter of its path. */
const call = (endpoint: Endpoint, options?: object) =>
  endpoint.call(
    ...(endpoint.path.match(/\{\w+\}/g) ?? []).map(() => "1"),
    ...(options === undefined ? [] : [options]),
  );

/** How many requests were made for an endpoint. */
const sent = (requests: Request[], { method, path }: Endpoint) => {
  const url = BASE + path.replace(/\{\w+\}/g, "1");
  return requests.filter(
    (request) =>
      request.method === method.toUpperCase() &&
      request.url.split("?")[0] === url,
  ).length;
};

const documented = Object.entries(document.paths).flatMap(([path, item]) =>
  Object.entries(item)
    .filter(([method]) => METHODS.has(method))
    .map(([method, operation]) => ({
      key: `${method} ${path}`,
      form:
        typeof operation === "object" &&
        "requestBody" in operation &&
        FORM in operation.requestBody.content,
    })),
);

const keyOf = ({ method, path }: Endpoint) => `${method} ${path}`;

/**
 * The reads that are a `POST` for their body alone: each search of a
 * list, and the answer of a block. Each writes nothing, and is tried
 * again as a `GET` is.
 */
const READS = new Set(
  documented
    .map(({ key }) => key)
    .filter((key) => key.endsWith("/search") || key === "post /web/blocks"),
);

describe("the client", () => {
  it("names every endpoint of the document, once", () => {
    const { declared } = make(() => new Response(null, { status: 204 }));
    expect(declared.map(keyOf).sort()).toEqual(
      documented.map(({ key }) => key).sort(),
    );
  });

  it("tries every read three times, a search and the answer of a block among them, and sends anything else once", async () => {
    const { declared, requests } = make(
      () => new Response(null, { status: 503 }),
    );
    await Promise.all(
      declared.map((endpoint) => call(endpoint).catch(() => {})),
    );
    for (const endpoint of declared) {
      expect(sent(requests, endpoint), endpoint.name).toBe(
        endpoint.method === "get" || READS.has(keyOf(endpoint)) ? 3 : 1,
      );
    }
  });

  it("sends a form to every endpoint that takes one, and to no other", async () => {
    const { declared, requests } = make(
      () => new Response(null, { status: 204 }),
    );
    const writes = declared.filter((endpoint) => endpoint.method !== "get");
    const file = new File([new Uint8Array([1])], "photo.png");
    await Promise.all(
      writes.map((endpoint) => call(endpoint, { body: { file } })),
    );

    const forms = requests
      .filter((request) =>
        request.headers.get("content-type")?.startsWith(`${FORM}; boundary=`),
      )
      .map((request) => request.method.toLowerCase() + " " + request.url);
    const expected = writes
      .filter((endpoint) =>
        documented.some(({ key, form }) => form && key === keyOf(endpoint)),
      )
      .map(
        ({ method, path }) =>
          `${method} ${BASE}${path.replace(/\{\w+\}/g, "1")}`,
      );
    expect(forms.sort()).toEqual(expected.sort());
    expect(expected).not.toHaveLength(0);
  });
});
