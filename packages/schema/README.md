# @bbf/schema

The shapes the site's APIs speak, as [zod](https://zod.dev) schemas, and the
types inferred from them: the wire types. One declaration serves every side
of a request. The server checks what it is asked and what it hands out
against it, the app types its props and composables with it and checks what
it receives, the pages' front matter is read through it, and the OpenAPI
document is built from it: each schema carries its own description and
examples through zod's `.meta()`, as [zod-openapi](https://github.com/samchungy/zod-openapi)
reads them.

A schema here is what crosses the wire, not what is stored. A row of
[`@bbf/database`](../database) is the database's shape, named by its
columns; a transform of [`@bbf/utils`](../utils) turns it into the shape
declared here before an endpoint answers with it, and turns an input here
into a query's arguments before it runs.

## Layout

```
src/models/      what the API answers with: one file per kind of thing
  about.ts       About Us as the admin reads it
  blocks.ts      the blocks a page of the site is made of and the kinds a page is made as, a block answered, and a page as the site draws it
  connect.ts     the connect page as the admin reads it, and its front matter as the site reads it
  content.ts     a document of the content as the admin reads it, an article or a file, and the documents of one folder
  document.ts    a page as the site renders it: the tree of what is written, its front matter in it
  folder.ts      a folder of the content as the admin reads it, and the folders of one level
  link.ts        where a link leads: a path of the site, or a web address
  event.ts       an event of the church, the list of them, and the days and times it names
  hast.ts        rich text as the API serves it: an HTML syntax tree of elements and text
  person.ts      someone of the church as the admin reads them, the staff as the site lists them, and their roles
  status.ts      the statuses a sermon passes through
  sermon.ts      a sermon preached at the church, and the list of them
  page.ts        a page's front matter: its title, description and image
  slug.ts        what names a thing in an address
  view.ts        a saved view of one of the admin's lists as the admin reads it, and the lists that have them
src/input/       what a request carries, one file per group of endpoints
  about.ts       About Us: the metadata and the body of a write
  connect.ts     the connect page: the metadata and the body of a write
  content.ts     the documents of the content: the query of a folder's, the metadata and the body of a write, where one is filed, and a file as it is uploaded
  folder.ts      the content's folders: the id of one, the query of a level's, the name of a write, and where one is
  event.ts       the events: the path of one, the query of the list, the body of a write
  person.ts      the people: the id of one, the query of the list, the body of a write
  sermon.ts      the sermons: the path of one, the query of the list, the body of a write
  view.ts        the saved views: the list one is of and its id, the payload each list's views are held to, and the body of a save
src/index.ts     every schema, models and inputs
src/types.ts     the type each schema infers, and nothing else
tests/models/    what each model accepts and rejects
tests/input/     what each input accepts and rejects
tests/openapi.ts the document the schemas render to
```

A kind of thing the API speaks of has a file under `models/`, named for it
in the singular, and the group of endpoints around it has a file of the
same name under `input/`. The schemas are `camelCase` values, and
`types.ts` infers each one's type under its `PascalCase` name. A new wire
type is a new schema in the file of its kind, or a new file, exported from
that directory's `index.ts`, and a type beside it in `types.ts`.

A model is the response: `churchEvent`, `staffMember`, `sermon`,
`page`, with `churchEvents`, `staffMembers` and `sermons`, the lists the
API answers with, and the primitives they are built from — `eventDay`,
`eventTime`, `slug`, `contentStatus`, `personRole`, `mime`, and `hast`, rich text
as an HTML syntax tree. A column written as Markdown — a sermon's `body` —
goes over the wire as `hast`: the tree the site's pages are built to,
which the app renders with its own components, so the wire never carries
Markdown and the app never parses it. `@bbf/utils`'s `toHast` builds it,
through the same presets as the pages. A body still takes the Markdown:
`sermonBody.body` is the string as written. A person's `bio` and an
event's `body` are `hast` everywhere: the admin's editor writes the tree,
`personBio.bio` and `eventArticle.body` carry it, and the site reads it as
it was stored. A person is written in three parts, each on its own, so a
save of one never replaces another: `personBody` is their details,
`personBio` their bio, and `personAvatar` their photo as it is uploaded, a
JPEG, PNG or WebP file of `PERSON_AVATAR_SIZE` at most. Their name is written
in its two parts, `firstName` and `lastName`, and a record carries it in
full beside them, as `name`. A person is whoever the church keeps a row
for, and their `personRole` says who they are to it: `pastor`, `elder` and
`staff` serve it and are whom the site lists, as `staffMember`, and a
`member` belongs to it and is the admin's alone to read. A `personRecord`
carries what the site is never served: their `address` and their `birthday`. An event is written
the same way: `eventBody` is its details, `eventArticle` what is written
about it, and `eventImage` its picture as it is uploaded. A page of the site
is written in two: `contentBody` is its metadata, what a page's front matter
carried when the pages were Markdown — its slug,
its title and its description — and `contentArticle` what is written on
it, as `hast`, the site's own blocks among its elements. `contentForm` is
the metadata as the admin's form holds it. Where a page is filed is
written on its own too: `contentPlacement` is the folder it is moved to,
none for the top, and `contentDraft` is the one write that carries both,
a new page's metadata and the folder it is made in. A folder of the content
follows: `folderBody` is its name, `folderPlacement` the folder it is
inside, and `folderDraft` a new one's name and where it is made. A page is a document
of the kind its `mime` says, a media type, since the content is to hold
the site's static assets beside its pages: a page is made an article,
`ARTICLE_MIME`, the site's own type, and a file is of the type it is
uploaded as, `FILE_MIME` where it names none. `contentFile` is a file as
it is uploaded, of any type but an article's, not empty and
`CONTENT_FILE_SIZE` at most, 4 MB; `fileName` is what it is called, one
step of a path, and `fileBody` and `fileForm` are its metadata: that name
and a description, with no title, a file's name being its title.
A record with a `url` is a file, read there. One marked `locked` is built
in, one of the site's own assets that nothing was uploaded over, or a
folder of them: an asset's id is below zero, and its `url` is its path on
the site, which is its path in the content too. Its `size`, in bytes, is the database's to write, with what
the document holds, and a folder's `size` and `updatedAt` are of all that
is under it. The two pages with a table of
their own are written the same way, without an id or a slug: `aboutBody`,
a title and a description, and `aboutArticle`. The connect page follows: `connectBody` is
its title and description and how to find and reach the church — the
`address`, which alone must be written, the `phone`, the `fax`, the
`email` and the `hours` its office keeps, a line of text to a line of the
page — `connectArticle` what is written on it, and `connectPage` its front
matter as the site reads it. An input is one part of a request, named for the
group and the part: `eventPath` is the path parameters of one event,
`eventsQuery` the query of the events list, `eventBody` what a write
carries. `eventWindow` is what the admin's calendar asks for, the events
held within a span of days, `from` its first to `to` its last, searched
and filtered as the admin's list is, and `eventRecords` what it is
answered with: every event of the span, unpaged. An event is written with the date it is held and whether it is
`recurring`: a recurring event is held every week on that date's day of
the week, which a record names as its `day` and the site's `churchEvent`
carries in place of the date. A body says what a model cannot: only a
recurring event picks its weeks, and an end comes after its start — the
rules the database's constraints keep, checked before a query runs. A person's phone number is ten digits, however they are
typed: `personPhone` takes the usual ways of writing one and keeps it one
way, as `530-555-0100`. Only a write is held to it, so a record with an
older number still reads. A sermon's body also carries what the site never
shows: the `status` that decides whether it reaches the site, a draft
until the body says otherwise. A person and an event carry none: whoever
serves the church, and whatever event is written, is on the site.

A page of the site's tree, the home page among them, is the preset's,
which takes a page of any kind and any block: `models/blocks.ts` is what
the site holds one to. `BLOCKS` names the blocks the site has, each under
the type a block is stored by, with the renderer that draws it, the
payload the admin writes of it and the props the API answers that with:
`hero`, `heroBlock` and `heroProps`; `prose`, `proseBlock`, a document of
HTML, and `proseProps`, its tree; `events`, `eventsBlock`, drawn as a
list, `listProps`; and `sermons`, `sermonsBlock`, drawn as cards,
`cardsProps`. A payload is plain strings and numbers, so a form is read
from it. `KINDS` names the kinds of page, each with the schema of its
settings and the parts of it that hold blocks: a `stack`, which has no
settings and one part, `main`. `siteContent` is what a page is made of,
held to both — a kind the site has, the settings of that kind, and under
each part blocks of the types it has, each with a payload its type reads —
which the API checks a write against before it stores it. `blockQuery` is
one block to answer, its type and its payload, and `blockAnswer` the props
it is answered with; `blockEntry` is a block of a page as it was answered,
`ready` with its props or `failed` with why, and `drawnPage` the preset's
published page with the `entries` of its blocks, under the name of each
part and then the block's id: all the site asks for to draw it.

A saved view is a named arrangement of one of the admin's lists, and every
list's are stored in one table, the arrangement as JSON, so the schema is
what holds each to its shape. `VIEW_SURFACES` names the lists that have
views, `people`, `content`, `events` and `sermons`, and `VIEW_PAYLOADS` and `VIEW_BODIES` carry, by
that name, the schema of the list's payload and of a save of it:
`peopleView` and `peopleViewBody`, `contentView` and `contentViewBody`,
`eventView` and `eventViewBody`, `sermonView` and `sermonViewBody`.
`tableView` builds the payload of a view
over a table — its sort, its columns' order, pinning, visibility and widths, its
page's size and its search — from the columns the list's API sorts by and
filters by, so a view saved never asks the API for what it would refuse,
and a page stays within `LISTING_MAX_SIZE`. `browserView` builds the same
over a browser, which the content is: its one sort and its search, and not
the folder that is open, so a view is put in place wherever the browser
stands. `calendarView` builds it over a calendar, which the events are:
how much of time it shows at once, of the views the calendar offers, and
its search, and not the day it stands on. `timelineView` builds it over a
timeline, which the sermons are: its search alone, and not how far down it
was read. A save is checked against it;
`viewRecord` carries the payload back as it was stored, unchecked, so a
view saved before its list changed still reads, and the admin, which reads
each through the same schema, sets it aside rather than failing the list.
A list gains its views by a name in `VIEW_SURFACES` and a schema in each
of the two records, which the types hold to every name.

A sermon is what the church preached, not what YouTube lists: its `date` is
the day it was preached, its `speaker` who preached it, and its `video`
YouTube's id for its recording, when it has one. Its picture is its `image`
or, left out, the video's thumbnail, which the app derives from the id.

The package exports its sources: there is nothing to build. Every consumer
here reads TypeScript from a workspace package as it is.

## OpenAPI

Every schema is documented where it is declared. A model or a body is
`.meta({ id, description })`, so the document names it once under
`components.schemas` and refers to it from every operation that uses it:
`ChurchEvent`, `StaffMember`, `Sermon`, `Page`, `EventBody`,
`PersonBody`, `PersonBio`, `SermonBody`. A primitive used by both — `EventDay`, `EventTime`,
`ContentStatus`, `PersonRole`, `Mime` — is one component too, and so is `Hast`, with
`HastElement` and `HastText`, which refer to each other as a tree does; rendered the same in a request and a response. A field is
`.meta({ description, examples })`, and its format comes from its zod type:
`z.iso.date()` is `date`, `z.iso.datetime()` is `date-time`, `z.url()` is
`uri`, `z.email()` is `email`, a regex is its `pattern`.

The server builds the document, as it knows the paths. A path or query
object goes under `requestParams`, a body under `requestBody`, a model
under `responses`, and the document names and links them all:

```ts
import { createDocument } from "zod-openapi";
import { churchEvent, eventPath } from "@bbf/schema";

createDocument({
  openapi: "3.1.0",
  info: { title: "Butte Bible Fellowship", version: "1.0.0" },
  paths: {
    "/api/events/{slug}": {
      get: {
        requestParams: { path: eventPath },
        responses: {
          200: {
            description: "The event",
            content: { "application/json": { schema: churchEvent } },
          },
        },
      },
    },
  },
});
```

`tests/openapi.test.ts` builds this document over every schema and checks
what it renders: the components, their references, the parameters.

## Exports

- `@bbf/schema`: every schema, each a `camelCase` value, with `EVENT_DAYS`,
  the days of the week in the order `eventDay` accepts them,
  `SERMONS_LIMIT`, the most sermons one request lists, and `BLOCKS` and
  `KINDS`, the blocks and the kinds of page the site has.
- `@bbf/schema/models`: the models alone; `@bbf/schema/input`: the inputs
  alone. `@bbf/schema/models/event` and the like reach one file.
- `@bbf/schema/types`: the type each schema infers, under its `PascalCase`
  name — `ChurchEvent`, `ChurchEvents`, `EventDay`, `EventTime`, `Hast`, `HastElement`,
  `HastText`, `ContentStatus`, `PersonRole`, `Mime`, `StaffMember`, `StaffMembers`,
  `PersonRecord`, `PersonListing`,
  `Page`, `PageDocument`, `ConnectDocument`, `Sermon`, `Sermons`, `Slug`, `EventPath`, `EventsQuery`,
  `EventBody`, `ContentRecord`, `ContentRecords`, `ContentBody`, `ContentForm`,
  `ContentArticle`, `ContentPlacement`, `ContentDraft`, `FolderRecord`,
  `FolderRecords`, `FolderBody`, `FolderPlacement`, `FolderDraft`,
  `AboutRecord`, `AboutBody`, `AboutForm`, `AboutArticle`, `Link`,
  `PersonId`, `PersonQuery`, `PersonBody`, `PersonForm`, `PersonBio`, `SermonPath`, `SermonsQuery`,
  `SermonBody`, `BlockType`, `PageKind`, `HeroBlock`, `ProseBlock`, `EventsBlock`,
  `SermonsBlock`, `HeroProps`, `ProseProps`, `ListProps`, `CardsProps`, `SiteBlock`,
  `SiteContent`, `BlockQuery`, `BlockAnswer`, `BlockEntry`, `DrawnPage`. Nothing here
  reaches a bundle: a file that only needs the shape imports from here and
  carries no zod.

```ts
import { churchEvent, eventPath } from "@bbf/schema";
import type { ChurchEvent, EventPath } from "@bbf/schema/types";

const { slug }: EventPath = eventPath.parse(getRouterParams(event));
const found: ChurchEvent = churchEvent.parse(row);
```

## In the app

`usePage` checks a page's front matter against `page` as it reads it, so a
page is typed where it is queried. `useStaff` parses the API's answer with
`staffMembers` and `useSermons` with `sermons`, rather than trusting it.

## Scripts

- `pnpm test`: checks what each schema accepts and rejects, and what the
  document renders.
- `pnpm typecheck`: checks the schemas and the tests.
