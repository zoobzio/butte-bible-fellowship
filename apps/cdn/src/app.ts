import type { StoredFile } from "@bbf/schema/types";

import type { Assets } from "./assets";

import { contentLocation } from "@bbf/schema";

import { tagsOf } from "./tags";

/**
 * How long Vercel's cache keeps what a path was answered with, in
 * seconds, before it asks again. It is short while nothing drops a path
 * from the cache as the content is written: a file changed is then read
 * anew within the minute. A browser keeps nothing without asking: it
 * checks what it holds on every read, which the cache answers.
 */
export const EDGE_AGE = 60;

/**
 * The media types a browser is let show as they are: what cannot carry a
 * script of its own. Anything else is served in a sandbox, where a script
 * it carries does not run.
 */
const PLAIN =
  /^(?:image\/(?:png|jpeg|gif|webp|avif|x-icon)|audio\/.+|video\/.+|font\/.+|application\/pdf|text\/(?:plain|css))$/;

/** What the CDN is made of: where it finds a file, and the assets under them. */
export interface CdnOptions {
  /**
   * The file of the content at a path, as an address writes the path, or
   * nothing where the content has no file there.
   */
  file: (path: string) => Promise<StoredFile | null>;

  /** The site's own assets, read where the content has no file. */
  assets: Assets;

  /** Reads a file from its store. */
  fetch: (url: string) => Promise<Response>;

  /** Told of a path that could not be answered as it should be. */
  onError?: (error: unknown) => void;
}

/** What is sent with every answer: anyone may read what is served here. */
const OPEN = { "access-control-allow-origin": "*" };

/** An answer with nothing to serve, which no cache keeps. */
const refusal = (status: number, title: string, headers = {}) =>
  new Response(JSON.stringify({ status, title }), {
    status,
    headers: {
      ...OPEN,
      ...headers,
      "content-type": "application/problem+json",
      "cache-control": "no-store",
    },
  });

/**
 * The steps of the path a request is for, or nothing where it names none:
 * the top, or what could be no path of the content.
 */
const stepsOf = (request: Request): string[] | undefined => {
  try {
    const steps = new URL(request.url).pathname
      .split("/")
      .filter((step) => step !== "")
      .map((step) => decodeURIComponent(step));
    const location = contentLocation.safeParse(steps);
    return location.success && steps.length > 0 ? location.data : undefined;
  } catch {
    return undefined;
  }
};

/** Whether a request holds what it asks for already, by its tag. */
const held = (request: Request, etag: string): boolean =>
  (request.headers.get("if-none-match") ?? "")
    .split(",")
    .map((tag) => tag.trim().replace(/^W\//, ""))
    .includes(etag);

/**
 * The CDN: a path of the content, answered with the file there. The
 * content's own files come first, each read from the store the API says
 * it is kept in, and where the content has none, the site's asset of
 * that path. A path with neither is a 404.
 *
 * What is served is kept by Vercel's cache under the tags of its path,
 * and checked by a browser on every read.
 */
export const makeCdn =
  ({ file, assets, fetch, onError }: CdnOptions) =>
  async (request: Request): Promise<Response> => {
    if (request.method !== "GET" && request.method !== "HEAD") {
      return refusal(405, "Method not allowed", { allow: "GET, HEAD" });
    }
    const steps = stepsOf(request);
    if (steps === undefined) return refusal(404, "Not found");

    /** An answer with something to serve, or with word that it is held. */
    const serve = (
      body: BodyInit | null,
      of: { mime: string; size: number; at: string },
      cache: string | null,
    ) => {
      const etag = `"${of.size.toString(36)}-${Date.parse(of.at).toString(36)}"`;
      const unchanged = held(request, etag);
      return new Response(
        unchanged || request.method === "HEAD" ? null : body,
        {
          status: unchanged ? 304 : 200,
          headers: {
            ...OPEN,
            "content-type": of.mime,
            ...(unchanged ? {} : { "content-length": String(of.size) }),
            etag,
            "last-modified": new Date(of.at).toUTCString(),
            "x-content-type-options": "nosniff",
            ...(PLAIN.test(of.mime)
              ? {}
              : { "content-security-policy": "default-src 'none'; sandbox" }),
            ...(cache === null
              ? { "cache-control": "no-store" }
              : {
                  "cache-control": "public, max-age=0, must-revalidate",
                  "vercel-cdn-cache-control": cache,
                  "vercel-cache-tag": tagsOf(steps).join(","),
                }),
          },
        },
      );
    };

    /** The asset of the path, where the content has no file there. */
    const asset = async (cache: string | null) => {
      const found = assets.find(steps);
      if (found === undefined) return undefined;
      return serve(
        await assets.read(found),
        { mime: found.mime, size: found.size, at: assets.at },
        cache,
      );
    };

    const fresh = `max-age=${EDGE_AGE}`;
    let stored: StoredFile | null;
    try {
      stored = await file(
        steps.map((step) => encodeURIComponent(step)).join("/"),
      );
    } catch (error) {
      // The API did not say whether the content has a file here. An asset
      // is served all the same, and kept by no cache: a file may stand
      // over it.
      onError?.(error);
      return (
        (await asset(null)) ?? refusal(502, "The content could not be read")
      );
    }
    if (stored === null)
      return (await asset(fresh)) ?? refusal(404, "Not found");

    const of = { mime: stored.mime, size: stored.size, at: stored.updatedAt };
    // Nothing is read of the store for a request that holds the file, or
    // asks for no more than what it is.
    const probe = serve(null, of, fresh);
    if (probe.status === 304 || request.method === "HEAD") return probe;
    try {
      const read = await fetch(stored.url);
      if (!read.ok) throw new Error(`The store answered ${read.status}`);
      return serve(read.body, of, fresh);
    } catch (error) {
      onError?.(error);
      return refusal(502, "The file could not be read");
    }
  };
