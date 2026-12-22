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
make dev          # Postgres, the site at :3000, the admin at :3001, the API at :3002 and the CDN at :3003, detached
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

The content's files and the site's assets are each read at their path
from the CDN, `http://localhost:3003`: a file uploaded to `Bulletins` in
the admin's content is at `http://localhost:3003/Bulletins/<its name>`,
and the asset `images/church.jpg` at
`http://localhost:3003/images/church.jpg`. [`apps/cdn`](apps/cdn) says how
it finds them.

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

The site's pages come in four kinds, by where their words are kept.

The home page is the root of the site's tree of pages, the `pages` table
[`@bbf/database`](packages/database) takes from its preset: a row with a
title and a description, of the kind `stack`, whose blocks stand one under
another in its one part, `main`. A block is stored as its type and what is
written of it, and the site has seven types: a `hero`, its words as rich
text beside a picture and a button, a `header`, a page's title over a
line about it, `prose`, rich text, `events`, the events held in the days
to come, `calendar`, the church's calendar, `sermons`, the latest
as cards, and `timeline`, every sermon in order, drawn as the admin lists them. The home page is a hero, prose, the events and the sermons, in
that order, which a migration made of the table of one row
it had. A page is a draft until it is published, and only a published one
is on the site. The admin's Pages section lists the tree, the home page and
the pages under it at its top, searched, filtered and sorted as its other
lists are, and a row opens the page at `/pages/[id]`, whose first
tab, Page, is its builder: the blocks of each part of the page, on cards
down the side, added, written, ordered and removed
beside the page as the site draws it, each block answered by the API as
it is for the site. A hero, a header and rich text are written where
they are drawn too, since what each holds is what it draws. An edit is kept in a draft until the bar at the foot
saves it; a page written by someone else since it was opened is not
written over without asking, and the header publishes the page or takes
it off the site.

About Us is a page of that tree too, at `/about-us`: a `header` block, the
site's own, over a `prose` block of what is written. The connect page
still has a layout of its own, and a table of its own in
[`@bbf/database`](packages/database), `connect`, of one row: whatever the
layout shows is a column of it. It carries a title, a description and what
is written on the page, as rich text, and how to find and reach
the church too — its address, which its map is drawn from, its phone
number, fax number and email, and the hours its office keeps, a line of
text to a line of the page. The migration that makes the table makes its row, and nothing adds
or removes one after: the structure of a page stays as it is deployed, and
every word of it is changed on that page's own in the admin,
at an address under `/pages`, whose first tab, Content, and its only one
yet, edits it. The admin's Settings are apart from them, a page of one
tab, Appearance, still blank. The Content tab is the editor a page of the
content has: the page's metadata
in a form on the left, over its table of contents, and what is written on
it in an editor on the right, the site's own blocks — an `invite-card` —
kept as they are through an edit.

Content is where all the church keeps for its site lives: rows of the
`content` table, each a document named by its slug with a title and a
description, filed in one of the folders made in the admin or at the top.
A document is of one of two kinds, which its media type says. An article
is written in the admin, in its editor; the site has no route that
serves one, its pages being those of its tree. A file is uploaded as it is, of any kind — a PDF, a
picture, a spreadsheet, a recording — 4 MB at most, and kept whole in the
Blob store the pictures are kept in, its row holding the URL it is read
at; its slug is the name it was uploaded with, which is its own among what
is beside it, so every folder may hold a `logo.png`, and is all it is
called by: a file has no title of its own, and its row's is its name. The
admin's Content section lists each document by that name, browses both by
folder, uploads as many files at once as are
picked to the folder that is open, and opens each on a page of its own:
an article in its editor, a file shown where the browser can show one of
its kind, with its link to copy. The database holds none until one is
written or uploaded.

Under what the database holds are the files of `packages/assets` — the
`images` folder, the `css` folder, the favicon — as `@bbf/assets` listed
them when it was built, each where it is on the site, so the content's
path to one is its URL (`/images/church.jpg`). They are built in: each is
browsed, shown and linked to as any file is, and none is renamed, moved
or removed. The admin offers no way to, and the API answers a write of
one with a 403. What changes them is a change to the repository. A file
uploaded to the path of one stands over it: the content shows the upload
in the asset's place, as the admin's own to change, and the asset again
once the upload is removed. A folder of theirs is added to as any folder
is, and is itself neither renamed, moved nor removed. The site still
serves the asset at that URL, whatever stands over it in the content:
serving the two as one is for a CDN the repository does not have yet.

Events is a page of the tree, at `/events`: a header over a calendar
block, which names a dataset and holds no events itself. A dataset is
Foundation's: the layer's `datasets/events.ts` asks the API for the
events as an app starts or is built, holds each as a JSCalendar entry
with the address of its own page, which the calendar links it to,
and the app serves what was built as a file of its own, which the
calendar reads, searches and steps through in the visitor's browser. So
an event the admin writes is on the calendar when the site is next
built, or its dev server next started, and an app waits for the API to
answer as it starts. An event's own page, `/events/[event]`, is still a
layout of the site's own over the event the API serves.

Sermons is a page of the tree too, at `/sermons`: a header over a
timeline block, which names the layer's `datasets/sermons.ts`, the
sermons the API lists, the latest first, a month to a group. A sermon's
row is the layer's `SermonTimeline`, the one the admin lists them with:
its picture, which is the link to its recording, and its title over who
preached it and the day. A sermon has no status: it is on the site from
the moment it is synced.
What is kept in the database is written in one language, as an event is.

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
tree of what is written with its front matter in it: the connect page
from its own table, at `/web/site/connect`. `useConnectPage` asks for it
through the SDK and checks its front matter against [`@bbf/schema`](packages/schema); the connect page's
carries how to reach the church. A
page's body renders through the module's `<Prose>`, with the components
under `app/components/prose/` in place of the elements and blocks they are
named for: `A.vue` renders every link as a NuxtLink in the reader's locale,
`InviteCard.vue` every `invite-card` block. The images the pages show are
in [`@bbf/assets`](packages/assets), served from the site's root.

A page of the tree is Foundation's, and is served as Foundation serves
it: `/published/page?path=` is the published page at the path, its kind
and the blocks of each of its parts as they were written.
`app/pages/[...path].vue` takes every address no other route does, the
home page's among them, `usePublishedPage` asks for the page there, and
`DrawnPage.vue` draws it: the layout of its kind, the layer's `PageStack`
for a stack, with Foundation's `<Blocks>` over the blocks of each part.
Each block is fetched by its adapter, the layer's `useSiteAdapters`, as
the page is built. A block that could not be fetched is not drawn, and
the rest of the page is.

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
unstyled parts. What only some pages wear, as a data table's or a form's
styles, is in `@bbf/assets` too, but outside that entry: the components that
need it load it, as `<style src="@bbf/assets/css/table.css">`, so a page
loads it only when one of them is on it. What only one page or component
wears is in the `app/assets/css` directory of its app, or of the Nuxt layer,
in a file the component's `<style>` block imports. No component holds CSS of
its own, which a test of each app checks. The styles are not scoped —
Markdown is slotted in and Foundation's popovers and menus portal to
`<body>` — so a class is named for its component (`site-footer-*`,
`theme-picker-*`) or for the pattern several share (`record-form-*`).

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
