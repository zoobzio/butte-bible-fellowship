# Butte Bible Fellowship

Website for Butte Bible Fellowship, built with [Nuxt 4](https://nuxt.com) on top
of the [`@zoobzio/foundation`](https://github.com/zoobzio/foundation) design
system layer.

## Setup

```sh
pnpm install
pnpm dev          # start the dev server at http://localhost:3000
```

## Local environment

`pnpm dev` runs the API over a Postgres of its own, in the process, at
`http://localhost:3002`. Neither the site nor the admin holds a database:
each reads through the API, and the admin writes through it, so a change
the admin makes is on the site at once. That Postgres is gone when the API
stops. To keep what is written, run them over a database in Docker:

```sh
make dev          # Postgres, the site at :3000, the admin at :3001 and the API at :3002, detached
make logs         # follow their output; `make up` runs them in the foreground
make psql         # a shell on the database
make down         # stop; `make reset` also drops the database
```

[`compose.yaml`](compose.yaml) bind-mounts the checkout into each app's
container, so the dev servers hot-reload the files you edit as they would
on the host. The API connects to the Postgres through the `pg` driver,
applying the migrations, the roles and the seeds as it starts, and the site
and the admin each send their `/api` on to the API. The database is also
on `localhost:5432`, so `pnpm dev` on the host can use it instead, with
the API's `BEZOAR_DRIVER` and `BEZOAR_URL`:

```sh
BEZOAR_DRIVER=pg BEZOAR_URL=postgres://postgres:postgres@localhost:5432/bbf pnpm dev
```

Signing in to the admin is the API's to do: Google's OAuth client, the
session's secret and the admin's origin are set in `apps/api/.env`, as
[`apps/api/.env.example`](apps/api/.env.example) lists them.

The containers use the host's `node_modules`, so `pnpm install` runs on the
host (`make dev` and `make up` run it), and a change to a package is built as it is on the
host, by the package's `prepare` script.

## Scripts

| Command          | Description                   |
| ---------------- | ----------------------------- |
| `pnpm dev`       | Start the Nuxt dev server     |
| `pnpm build`     | Build for production          |
| `pnpm generate`  | Prerender a static site       |
| `pnpm preview`   | Preview the production build  |
| `pnpm typecheck` | Type-check (`nuxi typecheck`) |

## Content

The site's pages come in three kinds, by where their words are kept.

The home page, About Us and the connect page each have a layout of their
own, and a table of their own in [`@bbf/database`](packages/database),
`home`, `about` and `connect`, of one row: whatever the layout shows is a
column of it. All three carry a title, a description and what is written
on the page, as rich text; the connect page carries how to find and reach
the church too — its address, which its map is drawn from, its phone
number, fax number and email, and the hours its office keeps, a line of
text to a line of the page — and the
home page carries its hero — a heading of one line of text, of which
the site draws what stands between asterisks (`**like this**`) as the
highlight, a paragraph, a
button and where it leads, and the picture, uploaded as an event's is,
with the site's own (`hero.image` in `app.config.ts`) standing in for
none. The migration that makes each table makes its row, and nothing adds
or removes one after: the structure of a page stays as it is deployed, and
every word of it is changed in the admin's Site section: a page of cards,
one for each of the three, each leading to that page's own in the admin,
at an address under `/site`, whose first tab, Content, and its only one
yet, edits it. The admin's Settings are apart from them, a page of one
tab, Appearance, still blank. The Content tab is the editor a page of the
content has: the page's metadata
in a form on the left, over its table of contents, and what is written on
it in an editor on the right, the site's own blocks — an `invite-card` —
kept as they are through an edit.

Content is the pages written in the admin, rows of the `content` table,
each named by its slug with a title, a description and what is written on
it: a collection of documents. The admin's Content section browses them
by folder, each filed in one of the folders made there or at the top, and
each opens on a page of its own. One with no layout of its own is served at `/<slug>` by
`app/pages/[page].vue`, as it is written. The database holds none until
one is written.

Events and Sermons are neither: each is its own layout over the events
and the sermons the API serves, and its title is a message of
[`@bbf/prose`](packages/prose), translated with the rest of the
interface, as the headings and labels of the connect page's cards are. What is kept in the database
is written in one language, as an event is.

The sermons come from the church's YouTube channel, named by its id in
the layer's `runtimeConfig.public.youtube.channel`. The admin's Sermons
section lists them on a timeline, the latest preached first, under the
month each falls in, each with a frame of its recording, and searches
them by free text and by title, speaker, status, summary and the day
preached. Its Sync with YouTube button reads the channel's
public feed, its fifteen newest uploads, and adds a sermon for each
recording the database does not hold: its title and who preached it, read
from a name of the form `Title - Speaker`, the first paragraph written
under it as its summary, and the Sunday it was published on or before as
the day it was preached. A recording held already is left as it is, so a
sync is safe to run again. Each is added published, as its recording
already is, and so is on the site at once. A sermon's title on the
timeline leads to its own page: its details in a form that is read and
not yet changed, its recording played beside them, and what is written
about it under that.

The API serves each page as the document a build of Markdown wrote, the
tree of what is written with its front matter in it: the home page, About
Us and the connect page from their own tables, at `/web/site/…`, and any
other by its slug from the content, at `/web/content/{slug}`.
`useHomePage`, `useAboutPage`, `useConnectPage` and `usePage` ask for one
through the SDK and check its front matter against [`@bbf/schema`](packages/schema); the home page's
carries its hero, and the connect page's how to reach the church. A
page's body renders through the module's `<Prose>`, with the components
under `app/components/prose/` in place of the elements and blocks they are
named for: `A.vue` renders every link as a NuxtLink in the reader's locale,
`InviteCard.vue` every `invite-card` block. The images the pages show are
in [`@bbf/assets`](packages/assets), served from the site's root.

## Language

The church's interface text lives in [`@bbf/prose`](packages/prose) as
[prosary](https://github.com/zoobzio/prosary) messages, not in components:
the site's at the top level, the admin's under `admin/`. The `@bbf/nuxt`
layer provides `$t` on the Nuxt app of both; each app's `app.config.ts`
names its navigation's messages by key.

The language is the visitor's own, not the route's: the prosary module picks
it from their cookie, else from the languages their browser asks for, and
renders the page in it. The layer's `LanguagePicker` — in the site's footer
and the admin's account panel — switches it in place and keeps the choice in
the cookie. The site's old `/es/…` addresses redirect to the page itself.

English is the only language authored. CI translates what the other locales
are missing on every pull request and commits the result; see the package.

## Architecture

Both apps extend [`@bbf/nuxt`](integrations/nuxt), the church's layer over
the `@zoobzio/nuxt` design system layer, from `nuxt.config.ts`:

```ts
export default defineNuxtConfig({
  extends: ["@bbf/nuxt"],
});
```

Neither app is a server over the database: neither has a `server/` or a
database of its own, and everything an app reads or writes is a call of
[`@bbf/sdk`](packages/sdk), the typed client of the API that
[`apps/api`](apps/api) hosts from [`@bbf/operations`](packages/operations).
The admin calls the endpoints that ask for a session, and the site those
under `web`, which ask for no caller and run as the database's `web` role:

```ts
// apps/admin/app/composables/people/removal.ts
const api = useApi();
await api.people.remove(record.id);

// apps/web/app/composables/sermons.ts
const api = useApi();
const listed = await api.web.sermons.list();
```

`useApi` is the layer's `usePress("api")`, which
[`@openapi-press/nuxt`](https://github.com/zoobzio/openapi-press) makes of
the SDK: in the browser it asks under the app's own `/api`, which the
module sends on to the API, and on the server it asks the API itself, with
the cookie of the request. The admin's sign-in is the API's too, sent on
from `/api/auth` by `@letters-patent/nuxt`, so the session cookie is the
admin's own and nothing is cross-origin.

The layer sets up the icons, theme, fonts, stylesheet, words and API
client every app shares, and holds the language and appearance controls
and the test support they share;
see [`integrations/`](integrations). The design system disables
auto-imports, so everything is imported explicitly — its modules come in
through the package's subpath exports:

```ts
import { createTable } from "@zoobzio/nuxt/factories/table";
```

Styling uses the aurora untheme tokens (`--surface`, `--space-*`, `--type-*`, …).
[`@bbf/theme`](packages/theme) builds the aurora preset, with the site's own tonal ramps, using
[untheme](https://github.com/zoobzio/untheme), and `@untheme/nuxt` renders it
into the app and mirrors the color scheme onto `<html>` as `data-color`.

### Styles

The design system's stylesheet is in [`@bbf/assets`](packages/assets), loaded
from `nuxt.config.ts` as `@bbf/assets/css/index.css`: the semantic elements,
the classes Markdown content wears, the shared controls and Foundation's
unstyled parts. What only one page or component wears is in a `<style>` block
of that component. The blocks are not scoped — Markdown is slotted in and
Foundation's popovers and menus portal to `<body>` — so a class is named for
its component (`site-footer-*`, `theme-picker-*`).

### Themes

The site's palette is a context of aurora's `theme` modifier — `bbf`, the
default — beside every aurora theme, all built into the app's theme. The
palette button in the footer opens a Foundation `Popover` whose `Command`
searches the themes the build's manifest lists, and the sliders button
beside it opens another with a `SegmentedControl` per remaining modifier —
color scheme, vibrancy, contrast, text size, density, corner radius, depth
and motion. The two are separate controls over the one untheme service.
Each choice is `useUntheme().swap(modifier, context)`; the untheme module
keeps the selection in its cookie and renders it on the server. There is no theme route and nothing to regenerate after upgrading
`@untheme/aurora`.

## Structure

```
app/
  app.vue           — root: NuxtLayout + NuxtPage
  types/            — the shapes the app speaks in
  constants/
  utils/            — pure functions
  composables/      — reactivity and the Nuxt instance, for the components
  components/       — template and style; the logic in a composable
  pages/            — routes
  layouts/, middleware/, plugins/
nuxt.config.ts      — extends @bbf/nuxt
```

### Layers

An app is a directed graph, and `apps/web/.oxlintrc.json` enforces it with
`no-restricted-imports`, one override per layer. A file imports by alias,
`~/<layer>/…`, so the layer is in the specifier, and a file may only import
the layers above its own:

| layer       | may import                                 | may not                                           |
| ----------- | ------------------------------------------ | ------------------------------------------------- |
| types       | types, external packages (`import type`)   | anything with a runtime                           |
| constants   | types, constants, external packages        | utils and below; the Vue runtime                  |
| utils       | types, constants, utils, external packages | the runtime; the API                              |
| composables | all of the above, and composables          | components                                        |
| the bottom  | composables, constants, types              | utils (put the logic in a composable); each other |

The bottom is `components`, `pages`, `layouts`, `middleware` and `plugins`.

### The API

What a Nuxt app's `server/` would hold is the API's: an endpoint of
[`@bbf/operations`](packages/operations) names the provider that does the
work and nothing else, a provider runs the queries of
[`@bbf/database`](packages/database) as its role, and the transforms of
[`@bbf/utils`](packages/utils) turn a row into the shape
[`@bbf/schema`](packages/schema) says the API serves. An app reaches it
through a composable alone, which asks for the client as it is set up:

```ts
// apps/web/app/composables/staff.ts
export const useStaff = () => {
  const api = useApi();
  return useAsyncData("staff", () =>
    api.web
      .staff()
      .then((data) => staffMembers.parse(data))
      .catch((): StaffMember[] => []),
  );
};
```
