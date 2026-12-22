# @bbf/database

The site's database, as SQL, built with [bezoar](https://github.com/zoobzio/bezoar)
into a typed client. A migration, a seed, or a query is one `.sql` file
under `src/`; `bezoar build` applies the migrations and the seeds to a
Postgres in memory, describes every query, and writes `.output/`, which is
what this package exports. An app imports the build and has the database:
the kit and the sources never reach it.

The build extends a preset, [`@zoobzio/database`](https://github.com/zoobzio/foundation/tree/main/packages/database):
the users of the admin, how each signs in and what each may do, the
saved views of its lists, and the pages of the site, a tree. Its migrations run before the site's own, and its
queries join the contract beside them. What it brings is written here
nowhere: this package adds the site's tables, the grants of its roles, and
the seed of which roles there are.

The tables are the site's kinds of data: `connect`,
the page with a layout of its own, a table of one row that
holds whatever its layout shows; `content`, the documents the admin keeps as its content, each named by
its slug with a title and a description, each filed in one of the `folders` or at the top,
and each of the kind its `mime` says, its media type, with a `size` in bytes: an article, the site's own
type, a page written in the admin with what is written on it as its `body`, or a file of any other type,
uploaded as it is and kept in a store, with where it is read as its `url`;
`folders`, the content's folders, each named and inside another or at the
top, however whoever writes it sorts them; `people`, everyone the church
keeps a row for, each in a `person_role` — pastor, elder, staff, member —
which is also the order they are listed in: the first three serve the
church and are the staff the site lists, and a member, which a person is
until given another role, belongs to it and is the admin's alone to read;
a person's name is written as a `first_name` and a `last_name`, with the
`name` in full a column the database keeps in step with them, and beside
what the site shows of them, their `title` among it, the table keeps what
it never does, their `address` and their `birthday`;
`events`, each held on a date, and every
week on that date's day of the week when it is `recurring`, with the page
written about it; and `sermons`, each preached on a day, with the page
written about it and its recording on the church's YouTube channel; and `appearance`, how the site looks over what its theme says, a table of
one row as the two pages are: the color the admin set each ramp of the
palette to as `seeds`, the overrides of the theme's tokens those come to as
`patch`, which is what the site applies, and the context of each modifier a
visitor starts with as `input`. Beside them, the preset's `users` is who may sign in to the admin app,
each with the `identities` they sign in by and the `roles` they hold, and
its `views` is the arrangements of the admin's lists each of them has saved:
one table for every list, each row a user's own, named for the list it is
over by its `surface`, with the arrangement itself as `payload`; its
`pages` is the tree of the site's pages, the home page its root and every
other under another by its slug, each of a `kind`, with the `config` of
that kind and, under `regions`, the blocks it is made of, each part of the
page a list of them, and a draft until it is published; and
`changes` is what the admin's lists that keep themselves up to date have
been through: a row for the `people`, one for the `content`, its
documents and its folders together, and one for the `sermons`, each a
`version` that a trigger makes one more with every statement that writes
to the list's tables.
A sermon carries a `content_status` — draft, published, archived —
published unless told otherwise, and only the published reaches the site; the people and the events carry none,
and whoever serves the church, and whatever event or page is written, is on
the site.

The queries are grouped by the app that runs them. `web` is the reads the
site needs and nothing else; `admin` is the full set of reads and writes
the admin app will be built on. The service nests the same way:
`db.web.events.weekly()` and `db.admin.events.create({ … })`. A role of the
same name holds each app to its group: `web` may only read the tables, and
`admin` may read and write them, so the database refuses what the service
would not have offered.

## Layout

```
bezoar.config.ts   the kit config: the output directory, the defaults for the rest
src/migrations/    the site's schema, after the preset's: search, people, events, sermons, content, pages, appearance, changes, the home page's move into the preset's pages, the content's files, and About Us's move into the preset's pages
src/seeds/         the people, the events, the admin's roles and the first admin user, each safe to run again
src/queries/web/   what the site reads: connect, content, staff, events, sermons, appearance
src/queries/admin/ what the admin app will read and write: the same, in full, the staff as the people they are among
                   (the users, the views and the pages are the preset's queries: identities, users, views, pages)
src/roles/         what each app's role may do: web reads, admin reads and writes
tests/             the build, run through @bezoar/testing
```

A query is named for its path: `events/list.sql` is `events.list`, and a
slot is `:name`, as in psql. A cast types a slot, an alias names a column,
and `RETURNING` types a write. The SQL decides what a call returns: a
statement with columns returns its rows, with `first` beside it for the
first row or `null`; one with none returns the count of the rows it changed.

## Queries

A query is named for what it does: `list` lists, `fetch` reads one.
`web.staff.list` lists the staff, everyone but the members, in their
order: by role, then by last name, then by first. The web reads every event: `web.events.list` is the
calendar's feed — every recurring event by the day of the week its date
falls on, Sunday first, then the one-offs on or after a date — and
`web.events.weekly` and `web.events.upcoming` are its two halves on their
own; `web.events.fetch` is an event's own page by slug, and alone carries
the event's `body`, the rich text written about it, which the lists leave
out. `web.sermons.list`
takes the newest published sermons, as many as asked, and
`web.sermons.fetch` is a sermon's own page by slug, which alone carries its
`body`, as an event's does.

`admin.people` has `list`, `fetch`, `create`, `update`, `photo`, `bio` and
`delete`, over every person, the staff and the members alike. `create` and `update`
write a person's details, and neither their photo nor their bio: `photo`
sets the photo's URL and `bio` the bio's tree, each on its own and each
null to clear it, so a save of one never replaces another. `list` is
one page, `size` rows from `offset`, sorted by the column `sort` names —
`name`, `role`, `title`, `email`, `phone`, `birthday`, `created_at` or
`updated_at`, by `name` being by the last name and then the first —
in `direction`, `asc` or `desc`, a null last either way, and then in the
list's own order, by role and last name, so `role` ascending is that order
itself, the staff as the site lists them and the members after; with `sort` null, a search lists the nearest first, a row the text
is in before one it is only near, and the rest keep the site's order; each
row carries `total`, how many rows the whole search holds, so
a page and its count are one query. It takes the search the admin
app's table commits, every part of it optional: `q`, text the name, the
email, the phone, the title, the summary, the address or the bio must carry
whatever its case,
taken as typed, so a `%` or `_` is the character and not a wildcard, or
must come near enough to in a run of words that a misspelling still finds
its person; `search`, a column the database keeps in step with the seven,
carries them as one text under a trigram index (`pg_trgm`), which serves
the substring and the near match alike, the latter by strict word
similarity at the extension's default threshold, the planner told what that
similarity costs (`search_cost`) so it reads the index rather than every
row, or, where those two find
nothing, for the swapped or dropped letter a trigram misses in a short
word, by each word typed coming within an edit or two of a word of the
text (`fuzzystrmatch`), which reads every row and so runs only then; a role held,
`role_is`, or not held, `role_not`, so `role_not` of `member` is the staff; on each text column, the `name`, `title`, `email`, `phone`, `summary`,
`address` and `photo`, the text it holds or does not, whatever its case, `name_is`
and `name_not`, which take `present` or `missing` too, for whether the
column is filled in, an empty one counted as missing, and the text it
carries, does not carry, starts with or ends with, as typed,
`name_contains`, `name_not_contains`, `name_starts_with` and
`name_ends_with`, a `%` or `_` the character as in the search, by
`like_escape`, and a column left empty not what it does not carry; and a
day each person was last changed or added `before`, `after`, `on`,
`on_or_after` or `on_or_before`, as `updated_before` and the like. Left
out or null, a part narrows nothing. The days are read in `tz`, the
church's IANA time zone, which every search passes.

`admin.events` has `list`, `fetch`, `create`, `update` and `delete`, by
`id`, and as the people have, a query for each part written on its own:
`image`, the URL of the event's picture, and `body`, the rich text
written about it. `create` and `update` write the details and leave both
alone. Its `list` is searched as the people's is: a page of `size` rows
from `offset`, each carrying the `total`; `q` looked for in the `search`
column the events migration keeps, the title, the slug, the summary
and the text of the body as one text, nearest first when no `sort` is
asked for; whether it recurs and the day of the week its date falls on,
held or not, `recurring_is` and `day_not` and the like; the text filters
on the `title`, `slug`, `summary` and `image`; and the day filters on the
`date` it is held, as it is written, and on the days it was `updated` and
`created`, read in `tz`; and for a calendar, the days it is held within,
`held_from` and `held_to`: a one-off whose date is among them, and a
recurring event that has begun by the last. `sort` names a column, `title`, `slug`, `day`,
`date`, `recurring`, `start_time`, `created_at` or `updated_at`, and after
any sort the admin's own order holds: the recurring events Sunday first,
then the one-offs by date. An event's day of the week is never stored:
`event_day_of` reads it from the date.
`admin.sermons` has `list`, `fetch`, `create`, `update` and `delete`, by
`id`. `batch` is what the admin's timeline reads: `size` sermons with no
`body`, the latest preached first and of a day the latest added, from the
first, or from after the sermon `after_date` and `after_id` name together,
the last of the batch before. It is searched as a list is, in the same
order: `q` is free text, read in the title, the speaker and the summary,
`status_is` and `status_not` a status held or not, each of `title`,
`speaker` and `summary` takes the text operators, and `date`, the day
preached, the day operators; each left null narrows nothing. `import` adds the recordings of the church's
YouTube channel the sermons do not hold yet, each published, in one
statement: `entries` is a JSON array, each entry a `video`, a `title`, a
`speaker`, a `summary`, the `date` it was preached, and a `slug` with the
`fallback` it goes by where another sermon has the slug. A video held
already is left as it is, so an import is safe to run again, and only the
sermons added come back.

The home page has no table and no query of its own: it is the root of the
preset's `pages`, read and written as any page of the tree is, and the
site's is `pages.published.resolve` of the path `/`. The pages migration
made it a table of one row, `home`, and the home blocks
migration moves it: the root takes the row's title and description, is
made a `stack`, and holds under `main` of its `regions` what the row held,
as four blocks in the order the old layout drew them — a `hero`, its
words as rich text, the heading an `h1` with its highlight an `em`, with
the site's own picture named where none was uploaded, a `prose` of what was written, as a document of
HTML, an `events` of seven days and a `sermons` of three, their headings
and links the page's own where they were the interface's words — the page
is published, and the table is dropped.

About Us has none either: it is the page of the tree at `/about-us`, the
first under the root. The pages migration made it a table of one row too,
`about`, and the about blocks migration moves it as the home page was
moved: a page is made under the root with the row's title and description,
a `stack` that holds under `main` a `header`, the title and the
description again as the page opens with them, and a `prose` of what was
written, as a document of HTML; the page is published and listed in the
site's menus, and the table is dropped. The old layout drew the contents
of what is written beside it, which a block of prose does not.

The events page had no table: the site drew it from the events. The
events page migration makes it a page of the tree at `/events`, the
second under the root: a `stack` that holds under `main` a `header`, the
title and the line the page opened with, and a `calendar` that names the
`events` dataset an app is built with. The events stay in their table.

`web.connect.fetch` reads the connect page the same way: its title and
description, the header it opens with, and how to find and reach the
church — the `address`, which the site draws the page's map from too, the
`phone`, the `fax`, the `email` and the `hours` its office keeps, a line
of text to a line of the page, each but the address null when the page
says nothing of it — over what is written on it, which is null until the
admin writes it. It takes no argument. `admin.connect` has `fetch`, which
adds when the row was last changed, `update`, which writes the metadata,
and `body`, what is written on the page, on its own. None takes an id, and
there is no `create` and no `delete`: the pages migration makes the row
with its table.

`web.content.fetch` is a page written in the admin, by its slug, with
its title, description and body, and `web.content.list` the slug of
every one: both read the articles alone, a file of the content being no
page of the site. `web.content.file` is a file by its path, `path` its
steps as a JSON array, the names of the folders it is filed under and last
its own: its media type, its size, where its store keeps it and when it
was last changed, or nothing where the path names no file, an article
among what is none. It walks the folders as the admin does, so the `web`
role reads a folder's name and where it is, and no other column of one. `admin.content` has `list`, `fetch`, `create`, `update` and
`delete`, by `id`, and `body`, what is written on the page, on its own:
`create` and `update` write the metadata — the slug, the title and the
description — and leave the body alone, and `create` takes the `folder_id`
the page is filed in from the start; `folder` files a page in another
folder afterwards, on its own, null for the top, and leaves when it was
changed as it was. What kind of document a row is, is its `mime`, its media type as it would
be served, lowercase: the content is to hold the site's static assets as
well as its pages, so no list of kinds is kept, and a type is whatever one
is. A page is made an article, `application/vnd.bbf.article+json`, the
site's own type for the tree the admin's editor writes, which the
content migration gives a row when nothing names
another. Its `size` is written with what it holds: `body` sets it to the
bytes of the body as text, zero for none, and whatever writes a document
of another type writes its size. `store` is that write: a file, kept as a
new document, with its `mime`, its `size` and the `url` the store it was
put in reads it at, filed in a folder from the start as `create` files a
page. The files migration keeps a document one or the other
(`content_kept`): an article has no `url`, and a file has one and no
`body`. It also lets a slug be any one step of a path (`content_slug_step`),
since a file is named as it was uploaded, and keeps it its own in two
ways: among all the articles (`content_article_slug`), since the site
serves an article at its slug alone, and among the documents of one
folder (`content_folder_slug`), so a file's name is taken only beside it.
`locate` finds the document of a slug in one folder, with its `mime`. Its `list` is not a page of a search, as the others'
are: it is every page filed in the folder `folder_id` names, or at the top
when it is null, and `sort` names `title`, `slug`, `mime`, `size`,
`created_at` or `updated_at`, the pages by title after any sort; `mime` is
filtered as the title and the slug are, so `mime_starts_with` of `image/`
is every image. The `search` column the
content migration keeps is still there, and no query reads it. No seed
writes a page: the content is empty until the admin writes one.

`admin.folders` has `list`, `fetch`, `create`, `update` and `delete`, by
`id`, and `parent`, where the folder is, on its own. `list` is the folders
inside the one `parent_id` names, or at the top when it is null, by name,
or by the `name`, `size`, `created_at` or `updated_at` its `sort` names in
`direction`, and each row carries `count`, how many folders and pages the
folder holds itself. Its `size` and `updated_at` are of all that is under
it, however deep: the bytes of every document, and when it, or anything
under it, was last changed. All three are columns of its row, which the
content migration keeps, so `list` and `fetch` read a
folder's row and nothing under it, however much that is. They are kept in
step by triggers, `content_carried` on the content and `folders_made` and
`folders_placed` on the folders: a document written, filed elsewhere or
removed, and a folder made, renamed, moved or removed, is carried by
`folders_carry` to the folder it is in and every folder above that, one
row to a level. So a write costs the depth it is made at, and takes the
rows above it for as long as it runs; a document moved leaves its own
`updated_at` as it was and changes both folders. A write of `content` or
`folders` that goes around the queries is carried the same way. `create` takes a name and the folder it is made in; `update`
renames one where it stands; `parent` moves one into another folder, or to
the top, and changes nothing when that folder is the folder itself or one
under it, so no folder is cut loose from the top. `delete` removes a folder
that holds nothing and leaves one that holds anything, which is how the
two tell a caller apart from a folder that is not there: a `fetch` first.
A name is a folder's own among the folders beside it.

The saved views are the preset's: `views.list`, `views.save` and
`views.delete`, each of one user's views of one list, the user named by
`user`, their id, and the list by `surface`. A view's `id` is text its
maker gives it, its own among that user's views of that list, so `save` is
the one write: it writes a new view, or gives the one there is its new
`name` and `payload`, and returns the row either way. The `payload` is
`jsonb`, and the database holds it to no shape: each list's arrangement is
its own, and the admin's API checks it against the surface's schema of
`@bbf/schema` before it is saved. A user removed takes their views along.

`admin.changes` has `fetch`, the `version` of the list a `surface` names,
as text: the mark a list is read at. The admin's API reads it before the
list and hands it back with it; asked for the list again with that mark,
it reads the mark alone, and the list only where the two differ. A count
is kept, and no date compared, because a row removed leaves nothing behind
to be found newer than a date, and because a count read before the list
is never ahead of it, where two clocks may be.

The users are the preset's too, under `users` and `identities`, and its
README says what each query does. A user is added by their email, with
`users.create`, and given a role with `users.assign`: `admin` or `editor`,
the roles of `@bbf/patents`, which are rows here and not a type, each with
the scopes it grants. The roles seed writes both, and owns what each
grants: run again, it restores it. A user is bound to Google's subject the
first time they sign in: `identities.claim` binds it to the user added by
that email, when Google is not bound to them yet, and `identities.user`
finds the user by it on every request after, with their `roles` and
`scopes`. The admin app passes `claim` only an email Google has verified,
and lets in no user with `disabled_at` set.

A person's `bio`, an event's `body` and a page's `body` are `jsonb`: the HTML tree (hast)
the app renders, written as the admin's editor hands it over and served to
the site as it is, where a sermon's `body` is the Markdown it was written
as. The seeds write an event's body through `hast_paragraphs`, each
paragraph of plain text a paragraph of the tree.

An argument written into a column the schema lets be null — a summary, a
title, an address, a birthday, a
bio, a body, an image, an end time, a sermon's `speaker` or `video`, an
event's `weeks` — is optional, and takes `null`; left out, it is null.
Every other argument is required, a sermon's `status` and an event's
`date` and `recurring` among them. Only a recurring event picks its
`weeks`, and the schema refuses anything else. A sermon's `slug` and its `video`,
YouTube's id for its recording, are each taken once; a sermon not yet
recorded has no video, and any number may.

## Roles

A role is `src/roles/<role>.sql`, named for the role, and holds the whole
of its grants: `roles` of bezoar revokes every privilege the role has
before it runs the file, so a grant taken out of the file is gone after
the next run. The build declares each role before the migrations and
applies its grants after them, and then plans every query as every role,
so the contract carries, by role, the queries the role may run.

`web` has `SELECT` on `connect`, `content`, `events` and `sermons`, on the preset's `pages`, and on the columns of `people` the site shows, a person's id, name, role, title, summary, bio, photo, email and phone, and nothing else.
It may run every read of them, the admin app's plain reads among them, and
no write; of the pages the site reads those that are on it, through the preset's queries of the published, which leave out a draft and every page under one; it may read nothing else the preset brings, the `users` and their `views` among it, nor `folders` or `changes`, which the site has no use for yet. Where a person lives and their birthday are columns it has no grant on, so the database refuses it `admin.people.fetch` and `admin.people.list`, and any read of its own that names them; that it lists the staff and not the members is its query's filter, as a sermon's status is. `admin` has `SELECT`, `INSERT`,
`UPDATE` and `DELETE` on `content`, `folders`, `people`, `events` and `sermons`, and on every table of the preset, with `SELECT` on its `user_access`, and `SELECT` and `UPDATE` alone on
`connect`, whose one row is neither added nor removed, and on `changes`, whose rows the triggers of the lists' tables write as whoever wrote to them, and may run every query. Each `id` is an identity column, which
Postgres fills without a privilege on its sequence, or for a user a UUID the database makes, so the tables are the
whole of each grant.

Each app scopes its service to its role, `bezoar: { role: "web" }` in
`@bezoar/nuxt`, and its connection then takes the role on every statement.
Who logs in as a role is the deployment's, not the package's: a role here
is a group that cannot log in, and the deployment makes a login user per
app, each a member of its role alone, with
`CREATE ROLE bbf_web LOGIN PASSWORD '…' IN ROLE web`. In production each
app connects as its own user, so the database holds the app to its role
whatever the app does, and the user can neither migrate nor grant: the
owner of the database applies the roles, the migrations and the grants
before the app deploys. In development each app runs a Postgres in the
process, applies everything as it starts, and takes its role as the one
superuser.

## Exports

- `@bbf/database`: the `contract`, the `isQuery` guard, and the `Contract`
  and `Query` types a consumer derives `Arguments`, `Row` and `Returns`
  from, through `bezoar`. The module holds no SQL.
- `@bbf/database/queries`: the SQL of each query, by name.
- `@bbf/database/migrations`: each migration as data, with its version and
  checksum, for `migrate`.
- `@bbf/database/seeds`: each seed as data, for `seed`.
- `@bbf/database/roles`: each role's grants as data, for `roles`.

```ts
import { makeBezoar } from "bezoar";
import { pg } from "@bezoar/pg";
import { contract } from "@bbf/database";
import { queries } from "@bbf/database/queries";

const db = makeBezoar(contract, { executor: pg(pool), queries });
```

## Scripts

- `pnpm build`: writes `.output/` from `src/`. Runs on install too, as
  `prepare`, so a workspace package can import the build without a step.
- `pnpm test`: builds a service over the output with `@bezoar/testing`, a
  PGlite in memory with the roles declared, the migrations applied, the
  grants applied and the seeds run, and one service per role beside it.
- `pnpm typecheck`: checks the config and the tests against the build.
