# @bbf/assets

The site's static assets: the files served as they are, such as the images
the pages show, and the design system's stylesheet.

## Layout

```
src/                   the assets, served from the site's root
src/favicon.ico        the mark, white on the brand blue, at 16 to 64px
src/images/            the images the pages show
src/css/               the design system's stylesheet
src/css/index.css      the entry: imports what every page wears (base, prose, components, blocks, fonts), in order
src/css/base.css       site properties, reset, page shell, links
src/css/prose.css      the measure, headings, body copy, quotes, images, tables
src/css/components.css the call to action, toggle button and Foundation's parts
src/css/blocks.css     the blocks of a page, as Foundation's renderers draw them: a stack, a hero, rich text, a list and cards
src/css/fonts.css      the font stacks, where @nuxt/fonts can see them
                       — the rest is outside the entry, loaded by the components that need it —
src/css/search.css     the search of Foundation's data table, data browser, calendar, timeline and explorer
src/css/table.css      Foundation's data table: toolbar, card, pagination
src/css/browser.css    Foundation's data browser: toolbar, trail, card of folders and files
src/css/calendar.css   Foundation's calendar: controls, toolbar, the grid of days and the agenda
src/css/timeline.css   Foundation's timeline: controls, the rail, each group's card of records
src/css/views.css      Foundation's saved views: the tabs over a table, the menu of a view's actions, the dialogs' forms
src/css/explorer.css   Foundation's explorer: toolbar and the tree of what it lists
src/css/form.css       Foundation's data form: the column of fields, their labels, inputs, selects, hints and errors
```

A file's path under `src/` is its URL: `src/images/tulips.jpg` is served at
`/images/tulips.jpg`, which is how a page refers to it.

The apps serve `src/` as public assets, from the Nuxt layer's
`nuxt.config.ts`.

One thing is built: `pnpm build` runs `scripts/manifest.mjs`, which lists
every file under `src/` — its path, its size, its media type — in
`.output/manifest.json`, exported as `@bbf/assets/manifest.json`. The API
reads it to show the assets in the admin's content, at the top and each
at its own path, read-only. A file or folder added at the top of `src/`
takes its name there, which nothing the admin keeps at the top may then
have. A file added to `src/` is there after the next build; a kind
of file the script does not know by its extension is listed as
`application/octet-stream`, so add its media type to the script's `TYPES`.

The favicon is `@bbf/icons`' `src/logo.svg` — the mark, drawn in
`currentColor` — in the palette's `primary-500` (`#367eff`) over a white
disc, so the cross and book read white rather than showing the tab behind
them. To redo it, copy the SVG, add
`<circle cx="705" cy="708" r="606" fill="#fff"/>` before its `<path>`, then:

```sh
for n in 16 32 48 64; do
  rsvg-convert -w $n -h $n --stylesheet <(echo 'svg{color:#367eff}') \
    mark.svg -o $n.png
done
magick 16.png 32.png 48.png 64.png src/favicon.ico
```

## Styles

An app loads the stylesheet by its entry, which the bundler compiles into
the app's own CSS:

```ts
export default defineNuxtConfig({
  css: ["@bbf/assets/css/index.css"],
});
```

It styles what any page of the site shares: the semantic elements, the
classes Markdown content wears (`.prose`, `.prose-figure`,
`.prose-aside-image`, `.events-table`), the blocks a page is made of, as
Foundation's renderers draw them (`.f-blocks`, `.f-block-hero`, `.page-stack`), the controls more than one component
uses (`.cta`, `.theme-toggle`), Foundation's unstyled parts (menu, popover,
command, toggle group, checkbox) and its data table (`.f-data-table`: the
search, the column manager, the card of rows and the pagination), scoped to
the table's root so any app that lists records gets the same table. Every value is a `@bbf/theme` variable, read
through the roles each modifier axis rebinds, but for the site properties
`base.css` declares: the display face, the site's measure, and the few
things aurora has no token for — the rule (`--rule`), the signature stripe
(`--gradient-signature`), the arch (`--arch`) and the hover lift
(`--lift`) — each bound per axis context there so that every setting the
footer offers shows.

What only one page or component wears is not here: it is in the `assets/css`
directory of the app that holds the component, or of the Nuxt layer for the
components the layer ships, in a file the component's `<style>` block
imports. No component holds CSS of its own.

A stylesheet here that only some pages need is left out of the entry and
loaded by the components that need it, as `<style src="@bbf/assets/css/form.css">`:
the bundler then emits it once, however many components name it, and a page
loads it only when one of them is on it.
