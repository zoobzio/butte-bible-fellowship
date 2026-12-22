# @bbf/nuxt

The Nuxt layer every app of the church extends: [`@zoobzio/nuxt`](https://github.com/zoobzio/foundation),
the design system's layer, with the church's icons, theme, fonts, stylesheet,
words and API client set up over it. An app extends it and names only
what is its own:

```ts
export default defineNuxtConfig({
  extends: ["@bbf/nuxt"],
});
```

## What it sets up

- `@nuxt/fonts`, with Newsreader and Work Sans.
- `@icon-sheets/nuxt`, over [`@bbf/icons`](../../packages/icons).
- `@untheme/nuxt`, over the [`@bbf/theme`](../../packages/theme) preset.
- `@openapi-press/nuxt`, over [`@bbf/sdk`](../../packages/sdk): the church's
  API as `usePress("api")`, typed from its OpenAPI document, and all an app
  reads or writes of the church's records: no app holds a database. The browser
  asks under the app's own `/api`, which the module sends on to the API;
  the server asks the API itself, with the cookie of the request.
  `NUXT_PRESS_CLIENTS_API_HOST` names where the API is, with the path it
  mounts at: `http://localhost:3002/api` unless set.
- `@prosary/nuxt`, over the [`@bbf/prose`](../../packages/prose) build: `$t`
  on every app, in the reader's language, which the module picks from their
  cookie, else their browser's languages. The site's pages are not of the
  build: the site reads each from the API, and renders it with the
  module's `<Prose>`.
- The stylesheet and public files of [`@bbf/assets`](../../packages/assets).
- Long-lived caching of `/_nuxt/**` and `/_fonts/**`, and the viewport meta.
- No auto-imports and no component scanning, as `@zoobzio/nuxt` has it.

## What it holds

The layer is named `bbf`, so an app reaches its code as `#layers/bbf/…`,
under `app/`, or under `shared/` for its constants. Nothing is
scanned or auto-imported: an app names what it uses, as it does the design
system's.

```ts
import ColorMode from "#layers/bbf/app/components/ColorMode.vue";
import { useThemes } from "#layers/bbf/app/composables/themes";
```

The layer's own files reach one another the same way, by `#layers/bbf/…`:
inside a layer, `~/` resolves against the app that extends it.

### The header

The bar along the top of every app: the brand, which leads home, then the
app's links, and at the far end the language and appearance controls, with
whatever the app adds after them in the default slot. An app configures it
in its `app.config.ts`, under `header`, as a `HeaderConfig`: the message
that names the line under the church's name, and its links, each a message
key and a path. The layer's own `app.config.ts` holds the default the app's
merges over: the site's tagline, and no links.

```ts
const header: HeaderConfig = {
  tagline: "admin.site.tag",
  links: [{ label: "admin.navigation.people", to: "/people" }],
};
```

```vue
<AppHeader>
  <AccountMenu />
</AppHeader>
```

| component          | what it is                                                         |
| ------------------ | ------------------------------------------------------------------ |
| `AppHeader.vue`    | the bar: brand, links, controls, the app's slot, the mobile menu   |
| `AppMobileNav.vue` | the links as a menu behind one button, in place of them on a phone |

`useNavigation`, under both, is the config in the reader's words: the way
home, the tagline, and each link, marked while its page or a page under it
is read (`isWithin`). `useHeaderHeight` publishes the bar's height to the
root as `--header-height`, which what sticks under it reads.

### The page header

The head of a page, which is one component in both apps: its title, with
what the page hands it around that.

```vue
<PageHeader
  title="Jane Doe"
  :back="{ label: 'Staff', to: '/people' }"
  :tabs="tabs"
>
  <template #actions><PersonMenu :record="record" /></template>
</PageHeader>
```

| prop or slot   | what it is                                                                 |
| -------------- | -------------------------------------------------------------------------- |
| `title`        | the page's one top-level heading                                           |
| `description`  | what the page says of itself, under the title                              |
| `back`         | a `PageLink`, a link to the page it names; or a label alone, the step back |
| `action`, `to` | the one thing to do: a link to `to`, or a button that emits `action`       |
| `tabs`         | the pages of a record, as `PageLink`s, the one being read marked           |
| `#actions`     | what else can be done, beside the title                                    |
| default slot   | what stands under everything else of the header                            |

A label alone as `back` leads up to the page this one is under
(`parentPath`), or steps back to the page that brought the reader here when
one did (`usePageBack`). `usePageTabs` marks the tab of the page being read.

The layer ships no CSS for it. Each app dresses its classes
(`page-header-*`) in `app/assets/css/components/page-header.css`, loaded
from the app's `nuxt.config.ts`, so the two apps share the component and
each keeps its own look: the site rules its title off in the signature
stripe, the admin hides that rule and sets what can be done beside the title.

### Language and appearance

The controls over the reader's language and the church's theme, which the
header offers in every app, each named in the reader's language from
`appearance.json` and `language.json` of `@bbf/prose`:

| component            | what it is                                                        |
| -------------------- | ----------------------------------------------------------------- |
| `LanguagePicker.vue` | a button that opens a searchable list of the languages, by name   |
| `ColorMode.vue`      | a button that switches the color scheme                           |
| `ThemePicker.vue`    | a button that opens a searchable list of the build's themes       |
| `ThemeSettings.vue`  | a button that opens a button group per modifier (contrast, text…) |

`useLanguages`, under the language picker, is the prosary module's locale
as the picker reads it: the name of the language being read, every language
by its own name — `Español`, from `languageName` — and `choose`, which
switches the app in place. The module holds the choice in a cookie, so the
next visit is read in it too. What a component resolves with `$t` follows
the switch on its own; what an app resolves once, as it sets a page up,
does not, and the admin keys its page by the locale for that.

The composables under the appearance controls — `useColorMode`, `useThemes`,
`useModifiers` — are the untheme service as the controls read it: each
selection held app-wide, persisted in a cookie so SSR renders it, and
changed through a view-transition cross-fade where the browser has one.

### The table of contents

A page's headings as a list of links beside it, the ones whose sections are
on screen marked: the admin lists the page being written, and a block of
rich text that asks for its contents lists them with it.

| file                             | what it is                                                                |
| -------------------------------- | ------------------------------------------------------------------------- |
| `components/TableOfContents.vue` | the list, of the `OutlineEntry`s it is handed: nothing for none           |
| `composables/outline.ts`         | `useOutline`, a tree's outline; `useOutlineSpy`, the entries on screen    |
| `composables/motion.ts`          | `useFrame`: a callback run once a frame however often it is scheduled     |
| `utils/outline.ts`               | `outline`, a tree's own headings with an id; `sectionsOnScreen`, the math |

Each entry links to its heading by id, so whoever hands the entries over
sees that the headings on the page carry them.

### Pages and blocks

A page of the site's tree is a kind and the blocks it is made of, and the
design system stores, edits and draws one. What the site has of both is
said here, as the design system takes it:

| file                        | what it is                                                                                                                                 |
| --------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------ |
| `shared/constants/pages.ts` | `SITE_KINDS`, the kinds of page, a `stack`; `SITE_KIND`, the kind a new page is                                                            |
| `composables/blocks.ts`     | `useSiteAdapters`: the blocks, each tied to its renderer, its schema and its name; `SITE_RENDERERS`, the renderers the site has of its own |
| `types/blocks.ts`           | the site's own renderers, added to the design system's `Renderers`                                                                         |
| `components/blocks/`        | the components of the site's own renderers: `BlockHeader`; `BlockProse` and `BlockSermons`, Foundation's with the site's parts in them     |
| `components/PageStack.vue`  | the layout of a stack: the blocks of its one part, `main`, one under another                                                               |

An adapter is the whole of a block: the schema of what is written of it,
which the design system reads its form from, and the `fetch` that makes
of that the props of its renderer. A hero and rich text hold their words
as rich text, a document of HTML, and draw the tree of it. Those two and
the header have a `write`, the other way, so the admin's builder edits each
where it is drawn; the events and
the sermons ask the API for the records they list, and the events are
laid out over the days to come by `@zoobzio/time`, each a JSCalendar
entry. A calendar is Foundation's `defineCalendarBlock` over the
`events` dataset, `datasets/events.ts`: the events the API lists as an
app starts or is built, each with the address of its own page as the
dataset's `link`, which the block reads in the visitor's browser,
and a timeline is `defineTimelineBlock` over the `sermons` dataset, the
same way, drawn by `SermonTimeline`, which the admin lists the sermons with too. A dataset asks the API through
`shared/utils/api.ts`, which waits for an API that starts beside the app.
The datasets are the layer's, so both apps are built with them. The site and the
admin draw a block through the same adapter, so the admin edits a page as
the site draws it. They are made in setup, as the API's client is. The
blocks are named from `admin/blocks.json` of `@bbf/prose` and the kinds
from `admin/pages.json`, and their styles are `blocks.css` of
`@bbf/assets`.

The design system draws a hero, rich text, a list, cards and an embed. A
block it has no renderer for is the site's own, and `header` is the first:
the title of a page over what the page says of itself. Whoever draws
blocks hands `SITE_RENDERERS` to `<Blocks>` or `<Page>` as its
`renderers`, over the design system's. Adding a block is:

1. Its adapter in `useSiteAdapters`: its schema, its renderer and its
   `fetch`.
2. Where no renderer of the design system draws it, the renderer's key in
   `types/blocks.ts`, and its component under `components/blocks/` and in
   `SITE_RENDERERS`.
3. Its name and description in `admin/blocks.json` of `@bbf/prose`, and
   its styles in `blocks.css` of `@bbf/assets`.

### Testing

The apps' tests share its support through the package, as `@bbf/nuxt/testing/…`:

| file                    | what it is                                                                                                     |
| ----------------------- | -------------------------------------------------------------------------------------------------------------- |
| `testing/imports.ts`    | the vitest shim for `#imports` every app shares: Vue, `useState`, `useUntheme`, `useLocale`, `useRoute`, `$t`… |
| `testing/components.ts` | the vitest shim for `#components` every app shares: `NuxtLink`, `Icon`, `Popover`, `Menu`…                     |
| `testing/press.ts`      | the church's API as the tests have it: `usePress`, each call answered by the `$fetch` a test stubs             |
| `testing/mount.ts`      | `withSetup` and `mountSuspended`, to run a composable or async setup                                           |
| `testing/page.ts`       | `stubPage`: the window's scroll, size and frames, for a test to move                                           |

An app's `tests/mocks/imports.ts` and `tests/mocks/components.ts` re-export
the shared shims and add what the app's own modules put there (the web's
pages of the API, the admin's `useAuth`, …). The shared `useNuxtApp` is
`$t` over the real build of `@bbf/prose`, and `setLocale` switches it, as
`setRoutePath` moves the shared `useRoute`; an app whose modules put more on
the Nuxt app spreads it into its own. An app's `vitest.config.ts` aliases the
virtual modules to its mocks and `#layers/bbf` to the layer, as Nuxt would.

## Layout

```
nuxt.config.ts                  the layer
app/app.config.ts               the header's default, which an app's config merges over
app/components/                 AppHeader and AppMobileNav; PageHeader; SermonTimeline, a sermon's row over Foundation's timeline, and blocks/BlockSermons, the timeline block drawn with it; LanguagePicker, ColorMode, ThemePicker and ThemeSettings; PageStack
app/assets/css/components/      the stylesheet of each component here that has one, which its `<style>` block imports
app/composables/                useNavigation and useHeaderHeight; usePageBack and usePageTabs; useLanguages, useColorMode, useThemes and useModifiers; useSiteAdapters
app/types/navigation.ts         HeaderConfig and its links, as an app configures them and as they render; PageLink, a link of a page's header
app/types/theme.ts              the themes and settings, as types
app/utils/locale.ts             languageName: a language's name in that language
app/utils/navigation.ts         isWithin: whether a path is a section's page or under it; parentPath: the page a page is under
app/utils/theme.ts              transition: a change as a view-transition cross-fade
datasets/events.ts              the church's calendar, as a dataset: the events the API lists, each a JSCalendar entry
datasets/sermons.ts             the church's sermons, as a dataset: the sermons the API lists
shared/utils/sermons.ts         watch, thumbnail and toPreached: a sermon's recording, its picture, and its day as a locale writes it
shared/utils/api.ts             listed: what the API lists at a path, as a dataset asks while an app is built
shared/constants/pages.ts       SITE_KINDS and SITE_KIND: the kinds of page the site has
testing/                        the test support the apps share
tests/                          the layer's own tests
```

The layer's files follow the same import graph as an app's, enforced by its
`.oxlintrc.json`.
