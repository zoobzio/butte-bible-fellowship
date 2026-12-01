import { createServer } from "node:http";
import { fileURLToPath } from "node:url";

import { toNodeListener } from "h3";

import { AUTH, BASE, makeApp } from "./app";
import { makeAuth } from "./auth";
import { readConfig } from "./config";
import { connect, prepare } from "./database";
import { makeLocalPictures } from "./pictures";

const config = readConfig();
const origin = config.origin ?? `http://localhost:${config.port}`;

const database = connect(config.database);
await prepare(database, config.database);

// Without an OAuth client and a secret to seal the session under, no one
// signs in: the site's endpoints serve, and the admin's answer 401.
const auth =
  config.google.clientId === "" || config.sessionSecret === ""
    ? undefined
    : makeAuth({ db: database.admin, prefix: AUTH, config });

const { app, apiary } = makeApp({
  connection: database,
  caller: async (event) => auth?.caller(event),
  ...(auth === undefined ? {} : { auth: auth.handler }),
  ...(config.localPictures
    ? {
        pictures: makeLocalPictures(
          fileURLToPath(new URL("../.data/avatars", import.meta.url)),
          origin,
        ),
      }
    : {}),
});

const server = createServer(toNodeListener(app)).listen(config.port, () => {
  console.log(`The API listens on ${origin}${BASE}`);
  console.log(`  ${apiary.endpoints.length} endpoints`);
  console.log(`  docs   ${origin}${BASE}/docs`);
  console.log(`  spec   ${origin}${BASE}/openapi.json`);
  if (auth === undefined) {
    console.log(
      "  sign-in is not configured: the admin's endpoints answer 401",
    );
  }
});

/** Stops the server: no new request, then the services and the database. */
const stop = () => {
  server.close(async () => {
    await apiary.dispose();
    await database.close();
    process.exit(0);
  });
};

process.on("SIGINT", stop);
process.on("SIGTERM", stop);
