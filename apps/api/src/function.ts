import type { IncomingMessage, ServerResponse } from "node:http";

import { fileURLToPath } from "node:url";

import { toNodeListener } from "h3";

import { AUTH, makeApp } from "./app";
import { makeAuth } from "./auth";
import { readConfig } from "./config";
import { connect, prepare } from "./database";
import { makeLocalFiles } from "./files";
import { makeLocalPictures } from "./pictures";

/** Where `pnpm dev` listens: the origin of a request, where none is set. */
const LOCAL = "http://localhost:3002";

/** The API, started: what answers a request, and what lets go of it. */
interface Running {
  listener: (request: IncomingMessage, response: ServerResponse) => unknown;
  dispose(): Promise<void>;
}

/**
 * Starts the API: reads the environment, connects to the database, does
 * the startup work the config asks for, and makes the app.
 */
const start = async (): Promise<Running> => {
  const config = readConfig();
  const database = await connect(config.database);
  await prepare(database, config.database);

  // Without an OAuth client and a secret to seal the session under, no one
  // signs in: the site's endpoints serve, and the admin's answer 401.
  const auth =
    config.google.clientId === "" || config.sessionSecret === ""
      ? undefined
      : makeAuth({ db: database.admin, prefix: AUTH, config });
  if (auth === undefined) {
    console.warn("Sign-in is not configured: the admin's endpoints answer 401");
  }

  const { app, apiary } = makeApp({
    connection: database,
    caller: async (event) => auth?.caller(event),
    ...(auth === undefined ? {} : { auth: auth.handler }),
    ...(config.localPictures
      ? {
          pictures: makeLocalPictures(
            fileURLToPath(new URL("../.data/avatars", import.meta.url)),
            config.origin ?? LOCAL,
          ),
          files: makeLocalFiles(
            fileURLToPath(new URL("../.data/files", import.meta.url)),
            config.origin ?? LOCAL,
          ),
        }
      : {}),
  });

  return {
    listener: toNodeListener(app),
    dispose: async () => {
      await apiary.dispose();
      await database.close();
    },
  };
};

/**
 * The API this process runs, kept where a reload of this module finds it.
 * A deployment evaluates the module once. `pnpm dev` evaluates it again on
 * every change, and each evaluation lets go of the last one's database
 * before it connects.
 */
const RUNNING = Symbol.for("bbf.api.running");
const held = globalThis as { [RUNNING]?: Promise<Running> | undefined };

/**
 * The running API, started once. A start that fails is forgotten, so the
 * next request tries again and one bad start does not hold the instance.
 */
const running = (): Promise<Running> => {
  held[RUNNING] ??= start().catch((error: unknown) => {
    held[RUNNING] = undefined;
    throw error;
  });
  return held[RUNNING];
};

const last = held[RUNNING];
held[RUNNING] = undefined;
const ready =
  last === undefined
    ? Promise.resolve()
    : last.then(
        (api) => api.dispose(),
        () => undefined,
      );

// Start as the module loads, not on the first request: a deployment
// connects while the instance boots. A failure is reported by the request
// that meets it.
void ready.then(running).catch(() => undefined);

/**
 * The function: the whole API behind one handler of Node's requests.
 * Vercel runs it as a Vercel Function, and `pnpm dev` serves the same
 * export with listhen.
 */
export default async (
  request: IncomingMessage,
  response: ServerResponse,
): Promise<void> => {
  let api: Running;
  try {
    await ready;
    api = await running();
  } catch (error) {
    console.error(error);
    response.statusCode = 503;
    response.setHeader("content-type", "application/problem+json");
    response.end(
      JSON.stringify({ status: 503, title: "The API could not start" }),
    );
    return;
  }
  await api.listener(request, response);
};
