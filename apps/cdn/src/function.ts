import type { IncomingMessage, ServerResponse } from "node:http";
import type { ReadableStream } from "node:stream/web";

import { existsSync } from "node:fs";
import { dirname } from "node:path";
import { Readable } from "node:stream";
import { pipeline } from "node:stream/promises";
import { fileURLToPath } from "node:url";

import manifest from "@bbf/assets/manifest.json" with { type: "json" };
import { createSdk } from "@bbf/sdk";
import { NotFoundError } from "openapi-press/error";

import { makeCdn } from "./app";
import { makeAssets } from "./assets";
import { locate, readConfig } from "./config";

const config = readConfig();
const sdk = createSdk({ baseUrl: config.api });

/**
 * Where the assets are: beside the function, where the build copied
 * them, or in `@bbf/assets` itself, as `pnpm dev` reads them.
 */
const built = fileURLToPath(new URL("./assets", import.meta.url));
const directory = existsSync(built)
  ? built
  : `${dirname(fileURLToPath(import.meta.resolve("@bbf/assets/package.json")))}/src`;

const cdn = makeCdn({
  file: async (path) => {
    try {
      return await sdk.web.content.file({ query: { path } });
    } catch (error) {
      if (error instanceof NotFoundError) return null;
      throw error;
    }
  },
  assets: makeAssets(directory, manifest),
  fetch: (url) => fetch(locate(config, url)),
  onError: (error) => console.error(error),
});

/**
 * The function: the CDN behind one handler of Node's requests. Vercel
 * runs it as a Vercel Function, and `pnpm dev` serves the same export
 * with listhen.
 */
export default async (
  request: IncomingMessage,
  response: ServerResponse,
): Promise<void> => {
  const headers = new Headers();
  for (const [name, value] of Object.entries(request.headers)) {
    if (value !== undefined) headers.set(name, [value].flat().join(", "));
  }
  const answer = await cdn(
    new Request(new URL(request.url ?? "/", "http://cdn.local"), {
      method: request.method ?? "GET",
      headers,
    }),
  );
  response.writeHead(answer.status, Object.fromEntries(answer.headers));
  if (answer.body === null) {
    response.end();
    return;
  }
  await pipeline(
    Readable.fromWeb(answer.body as ReadableStream),
    response,
  ).catch(() => {
    response.destroy();
  });
};
