// A client of the SDK over a `fetch` of the tests: what it sends, and what
// it does when the API fails.
import { afterEach, describe, expect, expectTypeOf, it, vi } from "vitest";

import { NotFoundError, ServerError, TimeoutError } from "openapi-press/error";
import { TIMEOUTS, createSdk } from "../src/index";

const BASE = "https://bbf.test/api";

type Answer = () => Response | Promise<Response>;

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json" },
  });

const problem = (status: number, code = "failed") =>
  new Response(JSON.stringify({ status, code, title: code }), {
    status,
    headers: { "content-type": "application/problem+json" },
  });

/** A client whose requests are answered in turn, the last answer repeating. */
const make = (...answers: Answer[]) => {
  const requests: Request[] = [];
  const fetch = vi.fn(async (request: Request) => {
    requests.push(request.clone());
    const answer = answers[Math.min(requests.length, answers.length) - 1]!;
    return answer();
  });
  const sdk = createSdk({
    baseUrl: BASE,
    fetch: fetch as unknown as typeof globalThis.fetch,
  });
  return { sdk, fetch, requests };
};

afterEach(() => {
  vi.useRealTimers();
});

describe("a call", () => {
  it("puts the parameters of the path and the query where they go", async () => {
    const { sdk, requests } = make(() => json({ id: 7 }));
    await sdk.people.get(7);
    await sdk.web.sermons.list({ query: { limit: 3 } });
    expect(
      requests.map((request) => `${request.method} ${request.url}`),
    ).toEqual([`GET ${BASE}/people/7`, `GET ${BASE}/web/sermons?limit=3`]);
  });

  it("is typed by the document", () => {
    const { sdk } = make(() => json(null));
    expectTypeOf(sdk.people.get).parameter(0).toEqualTypeOf<number>();
    expectTypeOf(sdk.web.events.get).parameter(0).toEqualTypeOf<string>();
    type Upload = Parameters<typeof sdk.people.avatar.upload>[1];
    expectTypeOf<{ body: { file: File } }>().toExtend<Upload>();
    expectTypeOf<{ body: FormData }>().toExtend<Upload>();
    expectTypeOf<{ body: { photo: File } }>().not.toExtend<Upload>();
    expectTypeOf(sdk.web.staff).returns.resolves.not.toBeAny();
  });

  it("throws the error of the status, with the problem's code", async () => {
    const { sdk, fetch } = make(() => problem(404, "person_not_found"));
    const error = await sdk.people.get(1).catch((thrown: unknown) => thrown);
    expect(error).toBeInstanceOf(NotFoundError);
    expect((error as NotFoundError).code).toBe("person_not_found");
    expect(fetch).toHaveBeenCalledTimes(1);
  });
});

describe("a read", () => {
  it("is tried again when the failure is transient", async () => {
    const { sdk, fetch } = make(
      () => problem(503),
      () => problem(500),
      () => json([{ id: 1 }]),
    );
    await expect(sdk.web.staff()).resolves.toEqual([{ id: 1 }]);
    expect(fetch).toHaveBeenCalledTimes(3);
  });

  it("gives up after two more attempts", async () => {
    const { sdk, fetch } = make(() => problem(503));
    await expect(sdk.web.staff()).rejects.toBeInstanceOf(ServerError);
    expect(fetch).toHaveBeenCalledTimes(3);
  });

  it("is tried again when an attempt runs out of time", async () => {
    vi.useFakeTimers();
    const { sdk, fetch } = make(
      () => new Promise<Response>(() => {}),
      () => json([]),
    );
    const staff = sdk.web.staff();
    await vi.advanceTimersByTimeAsync(TIMEOUTS.read + 1_000);
    await expect(staff).resolves.toEqual([]);
    expect(fetch).toHaveBeenCalledTimes(2);
  });

  it("is shared among identical calls in flight", async () => {
    const { sdk, fetch } = make(() => json({ id: 1 }));
    const [first, second] = await Promise.all([
      sdk.people.get(1),
      sdk.people.get(1),
      sdk.people.get(2),
    ]);
    expect(first).toBe(second);
    expect(fetch).toHaveBeenCalledTimes(2);
  });
});

describe("a write", () => {
  it("is sent once, whatever comes of it", async () => {
    const { sdk, fetch } = make(() => problem(503));
    await expect(sdk.people.remove(1)).rejects.toBeInstanceOf(ServerError);
    expect(fetch).toHaveBeenCalledTimes(1);
  });

  it("fails when it runs out of time", async () => {
    vi.useFakeTimers();
    const { sdk } = make(() => new Promise<Response>(() => {}));
    const removed = sdk.people.remove(1).catch((thrown: unknown) => thrown);
    await vi.advanceTimersByTimeAsync(TIMEOUTS.write);
    expect(await removed).toBeInstanceOf(TimeoutError);
  });

  it("sends an upload as a form, with the file in it", async () => {
    const { sdk, requests } = make(() => json({ id: 1 }));
    const file = new File([new Uint8Array([1, 2, 3])], "photo.png", {
      type: "image/png",
    });
    await sdk.people.avatar.upload(1, { body: { file } });
    const [request] = requests;
    expect(request!.method).toBe("PATCH");
    expect(request!.headers.get("content-type")).toMatch(
      /^multipart\/form-data; boundary=/,
    );
    const sent = (await request!.formData()).get("file") as File;
    expect(sent.name).toBe("photo.png");
    expect(sent.type).toBe("image/png");
    expect(sent.size).toBe(3);
  });

  it("uploads a file of the content to the folder its path names", async () => {
    const { sdk, requests } = make(() => json({ id: 1 }));
    const file = new File(["%PDF"], "Bulletin.pdf", {
      type: "application/pdf",
    });
    await sdk.content.upload({ query: { path: "Bulletins" }, body: { file } });
    const [request] = requests;
    expect(request!.method).toBe("POST");
    expect(new URL(request!.url).pathname).toMatch(/\/content\/file$/);
    expect(new URL(request!.url).searchParams.get("path")).toBe("Bulletins");
    const sent = (await request!.formData()).get("file") as File;
    expect(sent.name).toBe("Bulletin.pdf");
    expect(sent.type).toBe("application/pdf");
  });
});
