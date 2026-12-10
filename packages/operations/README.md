# @bbf/operations

The church's API, whole: what the admin reads and writes, and what the
site reads, as endpoints built by
[open-apiary](https://github.com/zoobzio/open-apiary) from one source. It
is framework-free: it does no HTTP, and knows nothing of who hosts it.
[`apps/api`](../../apps/api) is the h3 server that does.

It is built on the preset
[`@zoobzio/operations`](https://github.com/zoobzio/foundation/tree/main/packages/operations),
the layer under it: the users of the admin, their roles and scopes, and the
saved views of its lists, over the tables
[`@bbf/database`](../database) takes from `@zoobzio/database`.

| Part       | Routes                            | Scope                | Is                                                                       |
| ---------- | --------------------------------- | -------------------- | ------------------------------------------------------------------------ |
| `people`   | `/people`, `/people/{id}`, …      | `people:*`           | The people of the church, and each one's photo                           |
| `events`   | `/events`, `/events/held`, …      | `events:*`           | The events, and each one's picture                                       |
| `sermons`  | `/sermons`, `/sermons/sync`, …    | `sermons:*`          | The sermons, synced from the YouTube channel                             |
| `content`  | `/content?path=`                  | `content:*`          | The articles written in the admin, the files uploaded, and their folders |
| `site`     | `/site/about`, `/site/connect`, … | `site:*`             | The pages with a table of their own                                      |
| `pages`    | `/pages`, `/pages/search`, …      | `pages:*`            | The tree of the site's pages, the preset's, held here                    |
| `settings` | `/settings/appearance`            | `settings:*`         | How the site looks over what its theme says                              |
| `views`    | `/views/{surface}`, …             | `views:*`            | The saved views of the caller, in place of the preset's                  |
| `users`    | `/users`, `/roles`, …             | `users:*`, `roles:*` | The preset's own                                                         |
| `web`      | `/web/events`, `/web/page`, …     | none                 | What the site reads: what is published, and no more                      |

A read is `:read` and a write `:write`. The site's endpoints ask for no
caller.

## The admin and the site, from one source

The admin and the site read the same records, and not the same way: the
admin's `GET /events/{id}` is a row with everything on it, and the site's
`GET /web/events/{slug}` is what the site shows of it. Both are endpoints
of this package, so one server hosts both, and the site's are under
`/web`: two routes of one method that differ only in the name of a
parameter cannot share a path.

The site's pages are under `/web` too, each as the document the site
renders, the tree of what is written with the page's front matter as its
`data.matter`: `/web/site/about` and `/web/site/connect`
for the pages with a table of their own, and `/web/content/{slug}` for a
page written in the admin, which the site addresses by its slug alone,
wherever the admin has it filed.

A file of the content is no page, and the site addresses it by its path.
`GET /web/file?path=` answers the path with the file there, the names of
the folders it is filed under and last its own: its media type, its size,
and where its store keeps it. It is what whoever serves the content's
files at their paths asks, to read each from the store: a file keeps its
path's address however the store's own address of it changes. A path that
names nothing, a folder, or an article is a 404, `content_not_found`, and
so is one of the site's own assets, which no store keeps: an asset is
served from where it is built, and a file uploaded over one is found here
in its place.

A page of the tree, the home page at its root, is served as what it is
made of. `GET /web/page?path=` is the published page at the path, as the
preset's `GET /published/page` answers with it, and under `entries` each
of its blocks answered with the props of its renderer, by the name of its
part of the page and then its id, so the site draws a page from one call.
A block that cannot be answered is marked `failed` with why, and the rest
of the page is answered. `POST /web/blocks` answers one block, by its
type and what is written of it, for the admin to preview it as the site
would draw it: a read, and a `POST` for its body alone.

The pages themselves and every write of one are the preset's, under
`/pages`, and three endpoints of `src/endpoints/pages.ts` are the site's
own. `POST /pages` and `PUT /pages/{id}/content` take the place of the
preset's, which take any kind and any block: each holds what a page is
made of to `siteContent` of `@bbf/schema`, a kind the site has and blocks
of the types it has, and is a 400 for one that is not. `POST
/pages/search` is one branch of the tree as the admin lists it, as an
address reads: `{ folders, files, since }`, where every page at the path
the search finds is a file, the home page among those at `/`, and a page
that holds others is a folder too.

They do not share a database role either. The package holds the database
once for each, under one contract it leaves open:

```ts
// src/types/database.ts
export interface Connection {
  readonly admin: Bezoar<typeof contract, "admin">;
  readonly web: Bezoar<typeof contract, "web">;
}
```

A provider of the admin runs its queries on the first, as the `admin` role,
and the two providers of the site, `PublishedSite` and `DrawnPages`, on the second, as the
`web` role, which is granted what the site shows and nothing else. The
database holds each to its grants whatever an endpoint asks.

The server that hosts the API connects, and registers the two:

```ts
import bundle from "@bbf/operations";
import { ConnectionContract } from "@bbf/operations/contracts";
import { makeApiary } from "open-apiary";

const apiary = makeApiary(bundle).register(
  ConnectionContract,
  class {
    readonly admin = admin;
    readonly web = web;
  },
);
```

Every other contract has a class here. `PicturesContract` and
`FilesContract`, the store of the pictures and that of the content's
files, are each filled with Vercel Blob, and a server with no Blob store
registers a store of its own in the place of each. `AssetsContract`, the
site's own assets, is filled with the list `@bbf/assets` builds
(`@bbf/assets/manifest.json`): the content shows them under its own rows, each at
its own path on the site, each record and folder `locked`, and
answers a write of any with `content_locked`, a 403. A file uploaded to an
asset's path is read in its place, and removed, leaves the asset read there
again; a folder of the assets is added to as any folder is. `YoutubeContract` is filled with the church's channel, read
with no key.

## What differs from the routes a Nuxt app serves

The handlers the site and the admin had before they took to this API were
written for Nitro, and open-apiary is stricter in three
places. A client of the API follows these:

- **An error is a problem details object**, as RFC 9457 defines it:
  `{ type, title, status, detail, code }`, as `application/problem+json`.
  `code` is what to branch on: `person_not_found`, `name_taken`,
  `folder_gone`, `folder_not_empty`, `move_refused`, `not_a_document`,
  `not_an_article`,
  `content_not_found`, `event_not_found`, `sermon_not_found`, and those of
  open-apiary and of the preset.
- **A list that still stands is `null`, with a 200**, where Nitro answered
  an empty 204: an endpoint of open-apiary has one success status.
  `GET /people`, `GET /sermons` and `GET /content` answer so when asked
  with the `since` they last answered with.
- **The content is one route, `/content`, and its path is the `path` of
  the query**, where Nitro took whatever followed the route: a route of
  open-apiary has no catch-all. The path is written as the address writes
  it, its steps between slashes, each encoded as part of a URL.

A file of the content is uploaded to `POST /content/file`, the folder it
is kept in the `path` of the query: of any media type, 4 MB at most. It
is put in the store first and a document made of it, named by the file's
own name with what an address would misread written as hyphens; a file
the content then refuses, its name taken beside it, is dropped from the
store again, as a file is when its document is removed. `PUT /content`
renames it to any one step of a path, where an article keeps to a slug,
and `PATCH /content` writes nothing on it: `not_an_article`.

An upload is an endpoint that takes a form, with the file as its `file`,
and is tagged `upload`. The OpenAPI document lists its body as
`multipart/form-data`, and a request with any other body is a 415.

The build writes the types of the document beside it, as
[openapi-typescript](https://openapi-ts.dev) makes them, and the package
exports them as `@bbf/operations/openapi`: [`@bbf/sdk`](../sdk) is typed
from them.

## Layout

```
apiary.config.ts       the preset, the security scheme, the OpenAPI info
src/                   the API, in the layout the kit fixes
  endpoints/           one file for each part, each endpoint a named export
  providers/           one class in each file, over its contract
  contracts/           the contracts: the admin's, the site's, the database, the pictures, the files
  exceptions/          what a client tells apart, each a class with a code
  types/               the interface of each contract
  utils/               the plain functions under the providers
  constants/           the names of the database's constraints, the time zone, the channel
.output/               the build (generated, not committed)
tests/                 the built API over a Postgres in the process, and the utils
```

An endpoint holds no logic of its own: it resolves a provider and returns
what a method of it does. A provider answers with what the API answers
with, and throws the exception of what is not there. The validators are
[`@bbf/schema`](../schema) and the transforms [`@bbf/utils`](../utils).

## Scripts

- `pnpm build`: writes `.output`, and fails if the `exports` of
  `package.json` leave out a file of it. It also runs on install, by
  `prepare`.
- `pnpm test`: runs the built endpoints over a database with a service for
  each role. The tests read the build, so build before you test.
