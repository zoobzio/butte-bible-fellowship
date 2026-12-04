// The church's API, as the tests have it: the client of `@bbf/sdk`, each
// of its calls answered by the `$fetch` a test stubs, in place of a request.
//
// A call reaches the stub as the request it would have made: the path it
// is addressed to, under `/api`, and what it carries — its method, where
// that is not GET, its body, and its query. An upload carries its form.
// What the stub answers with is what the call answers with. What it throws
// is what the API refused with, where it carries a `status`, with its
// `data` as the problem the API answered; anything else is a request that
// never got an answer. Either comes out as the error of openapi-press the
// client itself would throw, and the hooks of the client fire around the
// call as they do around a request.
//
// The reliability the SDK declares for each endpoint is the SDK's own to
// test, and is left out: a call is one ask of the stub.
import type { Sdk, SdkConfig } from "@bbf/sdk";

import { createSdk } from "@bbf/sdk";
import { errorFromException, errorFromResponse } from "openapi-press/error";

/** The path an app asks for the API under. */
const BASE = "/api";

/** What answers a call: given the request it would have made. */
export type Stub = (path: string, request: Record<string, unknown>) => unknown;

/** The `$fetch` a test stubs, asked as a call is made. */
const stubbed: Stub = (path, request) =>
  (globalThis as unknown as { $fetch: Stub }).$fetch(path, request);

interface Options {
  body?: unknown;
  query?: unknown;
}

/** A call of the client, which names the endpoint it was declared for. */
interface Declared {
  meta: { method: string; path: string };
}

const isObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null;

/** The body of a call as its request carries it: a form, for one with a file. */
const carried = (body: unknown): unknown => {
  if (!isObject(body) || body instanceof FormData) return body;
  if (!Object.values(body).some((value) => value instanceof Blob)) return body;
  const form = new FormData();
  for (const [name, value] of Object.entries(body)) {
    form.append(name, value as Blob | string);
  }
  return form;
};

/** What a stub threw, as the error the client throws for it. */
const refused = (method: string, path: string, cause: unknown) => {
  const status = isObject(cause) ? (cause.status ?? cause.statusCode) : null;
  if (typeof status !== "number") {
    return errorFromException(method, path, cause);
  }
  const message = cause instanceof Error ? cause.message : "";
  const body = isObject(cause) && isObject(cause.data) ? cause.data : {};
  return errorFromResponse(
    method,
    path,
    new Response(null, { status, statusText: message }),
    body,
  );
};

const call =
  ({ method, path }: Declared["meta"], config: SdkConfig, stub: Stub) =>
  async (...args: unknown[]) => {
    const names = path.match(/\{\w+\}/g) ?? [];
    const options = (args[names.length] ?? {}) as Options;
    let index = 0;
    const address =
      BASE +
      path.replace(/\{\w+\}/g, () => encodeURIComponent(String(args[index++])));
    const verb = method.toUpperCase();
    const request = new Request(`http://api.test${address}`, { method: verb });
    const context = { method: verb, path, request };
    // The stub is asked as the call is made, with nothing waited on first
    // unless a hook asks for it: a test answers a request it holds open.
    const started = config.hooks?.onRequest?.(context);
    if (started instanceof Promise) await started;
    try {
      const answer = await stub(address, {
        ...(verb === "GET" ? {} : { method: verb }),
        ...(options.body === undefined ? {} : { body: carried(options.body) }),
        ...(options.query === undefined ? {} : { query: options.query }),
      });
      await config.hooks?.onResponse?.({
        ...context,
        response: new Response(null, { status: 200 }),
      });
      return answer;
    } catch (cause) {
      const error = refused(method, path, cause);
      await config.hooks?.onError?.({ method, path, error });
      throw error;
    }
  };

const bind = (branch: object, config: SdkConfig, stub: Stub): object =>
  Object.fromEntries(
    Object.entries(branch).map(([key, value]) => [
      key,
      typeof value === "function"
        ? call((value as Declared).meta, config, stub)
        : bind(value as object, config, stub),
    ]),
  );

/** The endpoints of the SDK, read off a client of it that is never asked. */
const declared = createSdk({ baseUrl: BASE });

/**
 * A client whose calls are answered by the stub given, in place of the
 * `$fetch` of the test: for an app whose tests answer some of the API
 * another way.
 */
export const makePress = (stub: Stub, config: SdkConfig = {}): Sdk =>
  bind(declared, config, stub) as Sdk;

export const usePress = (_name: "api", config: SdkConfig = {}): Sdk =>
  makePress(stubbed, config);
