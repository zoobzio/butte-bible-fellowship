import type { Connection } from "@bbf/operations/types";
import type { App, EventHandler, H3Event, RouterMethod } from "h3";
import type { Caller, IdOf } from "open-apiary";

import bundle from "@bbf/operations";
import {
  ConnectionContract,
  PicturesContract,
} from "@bbf/operations/contracts";
import document from "@bbf/operations/openapi.json" with { type: "json" };
import { createApiaryRouter, toH3Route } from "@open-apiary/h3";
import { createApp, createError, createRouter, defineEventHandler } from "h3";
import { makeApiary } from "open-apiary";

import { PICTURES_ROUTE, type makeLocalPictures } from "./pictures";
import { UPLOAD, defineUploadRoute } from "./uploads";

/** The path that the API mounts at. The `servers` of the document name it. */
export const BASE = "/api";

/** The path the sign-in of the admin is served under. */
export const AUTH = `${BASE}/auth`;

/** What the app is made over: what the server holds, and the API does not. */
export interface AppOptions {
  /** The database, once for each role of the API. */
  connection: Connection;

  /** Who a request is from, or `undefined` for a request with no caller. */
  caller: (event: H3Event) => Promise<Caller | undefined>;

  /** The sign-in of the admin: the session, the login and the logout. */
  auth?: EventHandler;

  /**
   * The pictures kept on this machine, in place of the store of the API,
   * for a server with no Blob store to write to.
   */
  pictures?: ReturnType<typeof makeLocalPictures>;
}

/**
 * Makes the service of the API, over the bundle and the document of
 * `@bbf/operations`, with the one contract the package leaves open filled:
 * the database, which the server connects to.
 */
export const makeService = ({ connection, pictures }: AppOptions) => {
  const apiary = makeApiary(bundle, { document }).register(
    ConnectionContract,
    class {
      readonly admin = connection.admin;
      readonly web = connection.web;
    },
  );
  if (pictures !== undefined) {
    apiary.register(PicturesContract, pictures.LocalPictures);
  }
  return apiary;
};

/**
 * Makes the app. `@bbf/operations` is the whole of the API, for the admin
 * and for the site alike: this file only hosts it. The router of
 * open-apiary has one route for each endpoint, and fails here if a
 * contract of the API has no class; with the document, it also serves
 * `/api/openapi.json` and `/api/docs`. What the server adds is ahead of
 * it: the sign-in, the uploads, whose bodies are forms, and the pictures
 * kept on this machine.
 */
export const makeApp = (
  options: AppOptions,
): { app: App; apiary: ReturnType<typeof makeService> } => {
  const apiary = makeService(options);
  const app = createApp();
  const router = createRouter();

  if (options.auth !== undefined) {
    router.use(`${AUTH}/:action`, options.auth);
  }
  if (options.pictures !== undefined) {
    router.get(`${PICTURES_ROUTE}/:name`, options.pictures.handler);
  }
  for (const entry of apiary.endpoints) {
    if (entry.tags.includes(UPLOAD)) {
      router.add(
        toH3Route(entry.route, BASE),
        defineUploadRoute(
          apiary,
          entry.id as IdOf<typeof bundle>,
          options.caller,
        ),
        entry.method.toLowerCase() as RouterMethod,
      );
    }
  }
  app.use(router);

  app.use(createApiaryRouter(apiary, { base: BASE, caller: options.caller }));

  // The routers pass on what no route takes. This handler answers it.
  app.use(
    defineEventHandler(() => {
      throw createError({ statusCode: 404, statusMessage: "Not Found" });
    }),
  );

  return { app, apiary };
};
