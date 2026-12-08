# @bbf/utils

The transforms between the site's two shapes of a thing: the row
[`@bbf/database`](../database) returns, named by its columns, and the wire
type [`@bbf/schema`](../schema) says the API speaks. Every app that reads
the database and answers with the API's shapes, or takes the API's inputs
and writes them, runs the same ones, declared once here.

A transform is a pure function, typed against both packages. `dto/` takes a
row and builds the model the API answers with: `toChurchEvent`,
`toStaffMember`, `toSermon`, and `toContentDocument`,
`toAboutDocument` and `toConnectDocument`, a page of the site as the document its app renders, and `toHeroProps`, `toProseProps`, `toEventsProps` and `toSermonsProps`, a block of a page as the props its renderer draws. `dao/` takes an input a request carries and
builds the arguments a query takes: `toEventArguments`,
`toPersonArguments`, `toSermonArguments`, `toContentArguments`. `vm/` takes a record the API
answered with and builds what a form holds, and back: `toPersonForm`,
`toPersonBody`. Nothing here touches a connection, a request or the
runtime: an app's composable runs the query and hands the row or the body
here, and a form hands its payload.

## Layout

```
src/dto/        a row into the model the API answers with, one file per kind
  about.ts      toAboutRecord: About Us's row into an AboutRecord; toAboutDocument: into the document the site renders
  blocks.ts     toHeroProps, toProseProps, toEventsProps, toSermonsProps: what is written of a block, and the records it lists, into the props its renderer draws
  connect.ts    toConnectRecord: the connect page's row into a ConnectRecord; toConnectDocument: into the document the site renders, how to reach the church in its front matter
  content.ts    toContentRecord: a page's row into a ContentRecord; toContentDocument: into the document the site renders
  document.ts   toDocument: front matter over a body, every heading with an id; ContentDocument, its shape
  event.ts      toChurchEvent: any row of the events into a ChurchEvent
  hast.ts       toHast: a column of Markdown into the Hast the API answers with
  person.ts     toStaffMember: a row of the staff into a StaffMember; toPersonRecord: a row of the people into a PersonRecord
  sermon.ts     toSermon: any row of the sermons into a Sermon
src/dao/        an input into the arguments a query takes, one file per kind
  about.ts      toAboutArguments: an AboutBody into what admin.about.update takes
  connect.ts    toConnectArguments: a ConnectBody into what admin.connect.update takes
  content.ts    toContentArguments: a ContentBody into what admin.content.create takes
  event.ts      toEventArguments: an EventBody into what admin.events.create takes
  person.ts     toPersonArguments: a PersonBody into what admin.people.create takes
  sermon.ts     toSermonArguments: a SermonBody into what admin.sermons.create takes
src/vm/         a record into what a form holds, and a form's payload into a body
  about.ts      toAboutForm: an AboutRecord into an AboutForm; toAboutBody: back
  connect.ts    toConnectForm: a ConnectRecord into a ConnectForm; toConnectBody: back
  content.ts    toContentForm: a ContentRecord into a ContentForm; toContentBody: back
  hast.ts       toHtml: a Hast into the HTML an editor holds; fromHtml: back
  person.ts     toPersonForm: a PersonRecord's details into a PersonForm; toPersonBody: a PersonForm into a PersonBody
src/events.ts   when the events are held: the events of a calendar day, the day after another, an event's slug and its address
src/hast.ts     toContent: any hast tree into the schema's shape, for dto/ and vm/
src/types.ts    the rows and the arguments the transforms speak, from the contract, and the forms
src/index.ts    every transform
tests/dto/      what each model is built as, from each shape of row
tests/dao/      what each argument is written as, from each body
tests/vm/       what a form holds from a record, and what a body is written as from a form
tests/events.test.ts  the days an event is held on, and what it goes by
tests/types.ts  the rows each transform takes and the queries its output fits
tests/database.test.ts  the round trip, through a Postgres in memory
```

A kind of thing has a file of its name under each direction, as it has
under the schema's `models/` and `input/`. A transform is `to<What>`, named
for what it builds; where two build the same thing from different sources,
as `toHast` and `fromHtml` both build a tree, the second is named for what
it takes. A new one is a function in the file of its kind, or a
new file exported from that directory's `index.ts`, and the row or
arguments type it speaks goes in `types.ts`.

## What a transform does

The database and the schema were drawn to the same shapes, so most of a
transform is the difference between a column and a field. What a row has
null in, a model leaves out: a `summary`, an event's `end`, a sermon's
`speaker` or `video`. What a body leaves out, the arguments write as null,
so an update that passes no `end` clears one; what a body defaults, a
sermon's `status` or whether an event recurs, is written as the body
parsed it. A time comes out of
Postgres as `HH:MM:SS` and the API says `HH:MM`; a `date` comes out as
`YYYY-MM-DD`, as the API says it.

A row's columns differ by query. Every list of the events has no `body`,
which is the event's own page's to carry, so `EventRow` lets a row do
without it and `toChurchEvent` takes any query's row of the events, the
admin's included. An event's row holds a `date` and whether it is
`recurring`, and the site knows a recurring event by its `day` and a
one-off by its `date`: `toEventDay` names the day of the week a date falls
on, `toChurchEvent` gives a recurring event that day and no date, and
`toEventRecord` gives the admin both.
`web.sermons.list` leaves out a sermon's `body` the same way, and
`SermonRow` lets it. Columns a model has no field for go nowhere: an admin
row's `id`, `position` and timestamps.

A column that holds Markdown — a sermon's body — reaches the wire
as the HTML tree the app renders, not as the string. `toHast` reads it
through `@prosary/parse` with the presets the pages are built with, `gfm()`,
`mdc()` and `rehype-slug` as `@bbf/prose`'s `prosary.config.ts` lists them,
less `matter()`, since a column carries no front matter; and builds the
schema's `hast` from the parser's tree node by node: an element's
tag, its attributes and what it holds, or a run of text. The position the
parser kept is not built, nor is an attribute left `undefined`, nor a node
Markdown never makes. Nothing is cast: the parser's shape goes in, the
wire's comes out, as with any row. `toSermon` runs a sermon's `body`
through it; the body a request carries, and the column, stay Markdown. A
person's `bio` and an event's `body` are stored as the tree already, and
`toStaffMember` and `toChurchEvent` check each against the schema's `hast`
as they read it.

A page of the site is stored as the tree too. `toContentDocument` builds what the API serves the site's `usePage`,
the document a build of Markdown wrote: the title and the
description as `data.matter`, over the body's children. `toAboutDocument`
builds the same of About Us's row, and
`toConnectDocument` of the connect page's, with how to find and reach the
church in the front matter beside them; all three go through `toDocument`. The admin's editor
writes no id on a heading, so each is given one here, by `rehype-slug`, as
the page is served, for the table of contents to link to.

A page of the site's tree, the home page among them, is made of blocks,
and `dto/blocks.ts` builds of each what the API answers it with: the
props of the renderer its type is tied to, as `@bbf/schema`'s `BLOCKS`
says them. A word left empty is left out, as one left out is, and a button
or a link is built only where it has both its words and where it leads.
`toHeroProps` builds a hero of what is written of it, its picture with no
words of its own. `toProseProps` reads a block's HTML through `fromHtml`
and gives every heading an id, as a page's are given. `toEventsProps`
takes the events and a date beside the block, and builds a list: an entry
for each time an event is held in the block's `days` from that date, day
by day and the earliest first, its title leading to the event's own page,
its time the church's own, written as if it were UTC, so whoever draws it
formats it in UTC. `toSermonsProps` takes the sermons, and builds a card
of each: the day it was preached and who preached it, its picture, its
own or the frame YouTube keeps of its recording, and its title leading to
the recording. Neither reads the records: whoever calls it hands them
over.

When an event is held is `src/events.ts`'s to say, for the transforms
and the site's calendar alike: `occursOn` and `eventsOn`, the events of a
calendar day, `heldOn`, those of a day of every week, `addDays`, `toDate`
and `dateOfDay`, `minutes`, and `slugOf` and `pathOf`, what an event goes
by and the address of its page. A date is a calendar day, and its
arithmetic is done in UTC, so a change of the clocks never shifts one.

An editor holds a bio as HTML, so `toHtml` writes the record's tree
through `hast-util-to-html` and `fromHtml` reads the editor's string back
through `hast-util-from-html`, as a fragment, and builds the schema's
`hast` from it node by node, through the same `toContent` the Markdown
pipeline's tree goes through: no position, no attribute left `undefined`,
no comment or doctype. A form holds a person's details and nothing else:
their photo and their bio are each written on their own, so `toPersonForm`
leaves both behind. What a form leaves blank, a body leaves out, as a
column's null is; what is written is trimmed. A form carries no `id` and
no timestamps: those are the record's, and the route's.

`toEventArguments`, `toPersonArguments` and `toSermonArguments` build what
`create` takes; an `update` takes the same and the `id` of the row it
replaces, so it is spread with one. `tests/types.ts` proves both fit, and that a row from
every query of a kind is taken, so a column renamed or a field added on
either side fails `pnpm typecheck` here, before it reaches an app.

## Exports

- `@bbf/utils`: every transform. `@bbf/utils/dto`, `@bbf/utils/dao` and
  `@bbf/utils/vm` reach one direction, and `@bbf/utils/dto/event` and the
  like one file.
- `@bbf/utils/events`: when the events are held, which the root does not
  export.
- `@bbf/utils/types`: `EventRow`, `StaffRow`, `SermonRow`, the rows the
  `dto/` transforms take, and `EventArguments`, `PersonArguments`,
  `SermonArguments`, what the `dao/` transforms build, each derived from
  the database's contract through `bezoar`; and `PersonForm`, what the
  `vm/` transforms speak, derived from the schema's `PersonBody` with the
  bio as a string.

The package exports its sources, as `@bbf/schema` does: there is nothing
to build. `@bbf/database` and `bezoar` are imported for their types alone,
and `@bbf/schema` for its types; what runs is `@prosary/parse` and
`rehype-slug`, the Markdown pipeline, `hast-util-to-html` and
`hast-util-from-html`, the two sides of HTML, and `objectively`, the typed
object helpers that keep the transforms free of casts.

```ts
// server/composables/events.ts
import { toChurchEvent, toEventArguments } from "@bbf/utils";

export const useEvents = (event: H3Event) => {
  const db = useDatabase();
  const weekly = () =>
    db.web.events.weekly().then((rows) => rows.map(toChurchEvent));
  const create = (body: EventBody) =>
    db.admin.events.create.first(toEventArguments(body));
  const update = (id: number, body: EventBody) =>
    db.admin.events.update.first({ ...toEventArguments(body), id });
  return { weekly, create, update };
};
```

## Scripts

- `pnpm test`: checks what each transform builds from each shape it takes,
  the round trip through a form, and runs the round trip through the
  database — a body written through `dao/` read back through `dto/` — over
  a PGlite in memory with the migrations applied and the seeds run, through
  `@bezoar/testing`.
- `pnpm typecheck`: checks the transforms and the tests against
  `@bbf/database`'s build and `@bbf/schema`'s types.
