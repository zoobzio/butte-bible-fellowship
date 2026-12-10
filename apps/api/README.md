# @bbf/api

The church's API, as one function: an [h3](https://h3.dev) app that hosts
[`@bbf/operations`](../../packages/operations) through the runtime engine
of [open-apiary](https://github.com/zoobzio/open-apiary). The package is
the whole of the API, for the admin and for the site alike. This app only
hosts it: it connects to the database, says who the caller of a request
is, and limits the size of an upload. There is no server of its own here:
`src/function.ts` exports a handler of Node's requests, which Vercel runs
as a Vercel Function and `pnpm dev` serves as it is.

## Run

```sh
pnpm --filter @bbf/api dev      # http://localhost:3002/api
```

[listhen](https://github.com/unjs/listhen) serves the function, and loads
it again when a file under `src` changes; each load lets go of the last
one's database before it connects. With nothing set, the function runs a Postgres of its own in the process,
migrated, granted and seeded as it starts. `http://localhost:3002/api/docs`
is a Scalar page over the document, and `/api/openapi.json` the document.
The site and the admin hold no database of their own: each sends its `/api`
on here. `make dev` runs it beside them, over the Postgres of
[`compose.yaml`](../../compose.yaml). [`.env.example`](.env.example) lists
what the environment sets.

```sh
curl localhost:3002/api/web/events      # 200: the site's reads ask for no caller
curl localhost:3002/api/people          # 401: the admin's ask for a session
```

## Build

```sh
pnpm --filter @bbf/api build    # .vercel/output
```

`scripts/build.mjs` bundles the function with esbuild, everything it
imports included: `@bbf/schema` and `@bbf/utils`, which the routes import,
are TypeScript sources, and a deployment has nothing to run them through.
It writes the bundle as `.vercel/output`, the layout of Vercel's
[Build Output API](https://vercel.com/docs/build-output-api): one function,
and one route that sends every request to it. A deployment takes that
directory as it is; [`vercel.json`](vercel.json) says only how and when to
build. The Postgres in the process is left out of the bundle: the function
imports it only when it is the driver, which a deployment never makes it.

In development the function does the startup work as it loads. A
deployment leaves that off, and starts connecting as the instance boots; a
start that fails answers 503 and is tried again on the next request.

## Layout

```
src/config.ts     what the server reads of its environment
src/database.ts   the connection: a service for each role, and the startup work
src/auth.ts       the sign-in of the admin, and the caller of a request
src/uploads.ts    the limit of the size of an upload, ahead of its route
src/pictures.ts   the pictures kept on this machine, in development
src/files.ts      the content's files kept on this machine, in development
src/app.ts        the engine, the h3 app and its routers
src/function.ts   the function: the app, started once, behind one handler
scripts/build.mjs the build of the function, for a deployment
```

## How it works

```ts
const apiary = makeApiary(bundle, { document }).register(
  ConnectionContract,
  class {
    readonly admin = connection.admin;
    readonly web = connection.web;
  },
);

app.use(createApiaryRouter(apiary, { base: "/api", caller }));
```

The database is the one contract the package leaves open. The server
connects once for the login user, which the startup work runs on, and once
for each role: an endpoint of the admin runs as the `admin` role and one
of the site as the `web` role. The login user of `BEZOAR_URL` is a member
of both.

The caller of a request is the user of its session: the server opens the
cookie letters-patent sealed, finds the user Google's subject signs in as,
and hands over their id with the scopes the database holds for them now.
A request with no session is not looked into, so the site's reads cost no
read of the users. The sign-in itself is the server's, under `/api/auth`:
it runs before there is a caller to authorize, so no endpoint of the API
holds it.

Ahead of the router of open-apiary are the routes the server adds: the
sign-in, the limit of the size of each endpoint tagged `upload`, and, in development with no Blob
store, the pictures kept in `.data`, at `/api/avatars`, and the content's
files, at `/api/files`. A file read there is read under the admin's
origin, so only what cannot carry a script, an image, a recording, a PDF
or plain text, is shown in place: anything else is handed over as a
download.

## Behind the admin

The admin holds no routes of its own: it sends its `/api` on here, sign-in
and all, so the browser only ever asks the admin's origin and the session
cookie is the admin's own. Two things follow for this server, both set by
`PUBLIC_ORIGIN`, the admin's origin: the redirect URI Google sends the
browser back to is the admin's `/api/auth/callback`, and a picture kept on
this machine is read at the admin's `/api/avatars`.
