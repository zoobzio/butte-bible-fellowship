# @bbf/api

The server of the church's API: an [h3](https://h3.dev) app that hosts
[`@bbf/operations`](../../packages/operations) through the runtime engine
of [open-apiary](https://github.com/zoobzio/open-apiary). The package is
the whole of the API, for the admin and for the site alike. This app only
hosts it: it connects to the database, says who the caller of a request
is, and limits the size of an upload.

## Run

```sh
pnpm --filter @bbf/api dev      # http://localhost:3002/api
```

With nothing set, the server runs a Postgres of its own in the process,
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

The server runs its TypeScript through [tsx](https://tsx.is), with no
build of its own: `@bbf/schema` and `@bbf/utils`, which the routes import,
are TypeScript sources.

## Layout

```
src/config.ts     what the server reads of its environment
src/database.ts   the connection: a service for each role, and the startup work
src/auth.ts       the sign-in of the admin, and the caller of a request
src/uploads.ts    the limit of the size of an upload, ahead of its route
src/pictures.ts   the pictures kept on this machine, in development
src/app.ts        the engine, the h3 app and its routers
src/server.ts     the Node server over the app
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
store, the pictures kept in `.data`, at `/api/avatars`.

## Behind the admin

The admin holds no routes of its own: it sends its `/api` on here, sign-in
and all, so the browser only ever asks the admin's origin and the session
cookie is the admin's own. Two things follow for this server, both set by
`PUBLIC_ORIGIN`, the admin's origin: the redirect URI Google sends the
browser back to is the admin's `/api/auth/callback`, and a picture kept on
this machine is read at the admin's `/api/avatars`.
