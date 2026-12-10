# @bbf/cdn

The church's files, each at its path: one function that answers a path of
the content with the file there. The content's own files come first, each
read from the store the API says it is kept in, and where the content has
no file, the site's asset of that path, as [`@bbf/assets`](../../packages/assets)
has it. A path with neither is a 404.

A file's address here is its path in the content, the names of the
folders it is filed under and last its own: it is the same address however
the store's own address of the file changes, so it is the one to write
into a page.

```
/Bulletins/Bulletin%202026-12-06.pdf    a file uploaded in the admin, filed in Bulletins
/images/church.jpg                      an asset, or the file uploaded over it
```

## Run

```sh
pnpm --filter @bbf/cdn dev      # http://localhost:3003
```

[listhen](https://github.com/unjs/listhen) serves the function, and loads
it again when a file under `src` changes. With nothing set it asks the API
of `pnpm dev`, at `http://localhost:3002/api`, and reads the assets from
`@bbf/assets` itself. `make dev` runs it beside the others.
[`.env.example`](.env.example) lists what the environment sets.

```sh
curl -I localhost:3003/images/church.jpg    # 200: an asset
curl -I localhost:3003/nowhere.pdf          # 404: nothing is there
```

## Build

```sh
pnpm --filter @bbf/cdn build    # .vercel/output
```

`scripts/build.mjs` bundles the function with esbuild and copies the
assets beside it, each at its path, in the layout of Vercel's
[Build Output API](https://vercel.com/docs/build-output-api): one
function, and one route that sends every request to it. The assets are no
static files of the deployment, which Vercel would serve ahead of the
function: a file of the content stands over the asset of its path, so the
function is asked first.

## Layout

```
src/config.ts     what the server reads of its environment, and where a file is read
src/assets.ts     the site's assets, found in the list made of them
src/tags.ts       the tags of a path, for the cache
src/app.ts        the CDN: a request answered with a file, an asset or nothing
src/function.ts   the function: the CDN behind one handler
scripts/build.mjs the build of the function, for a deployment
```

## How it works

A request names a path. The function asks the API what file the content
has there, `GET /web/file?path=`, which answers with the file's media
type, its size and where its store keeps it, and the function reads the
file from the store and sends it on. Where the API answers that there is
none, the asset of that path is served, and where there is no asset
either, a 404. The function holds no database, no store and no secret: it
is told where the API is, and nothing else.

An asset is found in the list `@bbf/assets` builds and never on the disk,
so a path names a file of the function only where the list has it. When
the API cannot be asked, an asset is still served, and a path with none
is a 502.

A file is sent as the media type the content has it as. One that could
carry a script, a page of HTML or an SVG, is sent with a sandbox as its
content security policy, so opened on its own it runs none.

## The cache

Each answer says how it is kept:

- **A browser keeps nothing without asking.** It checks what it holds on
  every read, by the file's `etag`, its size and when it was last
  changed, and is told with a 304 that it still stands.
- **Vercel's cache keeps a file** for `EDGE_AGE`, a minute, and answers
  those checks itself. It is that short while nothing drops a path from
  the cache as the content is written: a file changed is read anew within
  the minute.
- **Every answer is tagged** by its path and by each folder above it
  (`Vercel-Cache-Tag`), so that what is written at a path, a file put
  there or a folder renamed, can be dropped from the cache by the one tag
  of where it was written, with all that is under it.
- **A 404 is kept by no cache**, so a file is served as soon as it is
  uploaded.
