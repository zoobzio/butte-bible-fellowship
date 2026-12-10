# infra

The deployment, as Terraform: the Postgres project on Neon, the roles the
API connects as, and the three Vercel projects with the environment each is
given: the site, the admin, and the API both of them read and write
through, which deploys as a Vercel Function. One `terraform apply` is the whole of it. What an app needs at build
time, the build command, turbo-ignore and which branches deploy, stays in
the app's `vercel.json`, which Vercel reads from the commit and which
overrides the project's settings; this is the project around it.

## Layout

```
versions.tf       the providers and their versions; where the state lives
providers.tf      how each provider connects: Vercel, Neon, and Postgres as Neon's owner
variables.tf      the team, the repository, the region, the Neon organization, the domains, and the OAuth client
neon.tf           the Neon project: one branch, one database, its owner
database.tf       the `web` and `admin` groups and the login user of the API
vercel.tf         the three projects, their environment variables, and the Blob store of the pictures
imports.tf        adopts the Vercel project that already exists
outputs.tf        the ids, and the owner's connection string for migrations
tests/            `terraform test`: the roles, the connection string, the projects
```

This directory is the Terraform module: Terraform reads every `.tf` here,
keeps its lock file, its plugins and its state here, and finds its tests
in `tests/`.

## Apps

Neither the site nor the admin holds a database, a sign-in or a store: each
sends its `/api` on to [`apps/api`](../apps/api), and is given only where
that is. The API holds everything else.

| project | given                                                                                                                                     |
| ------- | ----------------------------------------------------------------------------------------------------------------------------------------- |
| web     | `NUXT_PRESS_CLIENTS_API_HOST`, the API with the path it mounts at                                                                         |
| admin   | the same, and `NUXT_LETTERS_PATENT_ORIGIN`, the API's origin, for the sign-in                                                             |
| api     | `BEZOAR_URL`, `SESSION_SECRET`, `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `PUBLIC_ORIGIN`, and the Blob store's `BLOB_READ_WRITE_TOKEN` |

An app is reached at `<project>.vercel.app` unless `domains` names a custom
domain for it, which is then added to its project. The API's
`PUBLIC_ORIGIN` is the admin's origin: the browser only ever asks the
admin, so Google sends it back there. The OAuth client must list
`<the admin's origin>/api/auth/callback` among its redirect URIs; that is
set in the Google Cloud console, and not here.

`SESSION_SECRET` is made here, and replacing it signs everyone out. The
API is given no `BEZOAR_MIGRATE`, `BEZOAR_ROLES` or `BEZOAR_SEED`: its user
can do none of that work, and a function should not do it as it starts.

## Database

[`@bbf/database`](../packages/database) names two roles, `web` and
`admin`, and says what each may do; who logs in as one is the deployment's.
Neon grants every role made through its own API membership in
`neon_superuser`, which can read and write every table, so the API's roles
are made in SQL instead, through the `postgresql` provider connected as the
project's owner:

- `web` and `admin`, groups that cannot log in. bezoar's `roles` skips
  declaring a group that exists and applies the grants to it.
- `bbf_api`, the login user of the API, a member of both groups and of
  nothing else. The API runs the admin's endpoints as `admin` and the
  site's as `web`, taking the role with `SET ROLE` on each connection. The
  user is `NOINHERIT`: it holds a group's grants only once it has taken the
  group, so a connection with no role can read nothing, and it can neither
  migrate nor grant.

The API is given its user as `BEZOAR_URL`, over Neon's direct host and not
its pooler: the pooler is PgBouncer in transaction mode, which keeps no
`SET` from one transaction to the next, so a role taken there would be
lost or handed to another client. Each instance of the function therefore
holds real connections, up to a pool for each role; Neon's smallest compute
allows about a hundred.

The owner's connection string is the `owner_database_url` output, for
whatever applies the roles, the migrations and the seeds before the API
deploys; it is never the API's.

## Storage

The API uploads each picture, a person's photo, an event's picture or the
home page's hero image, to a public Vercel Blob store,
`vercel_blob_store.avatars`, and writes the URL the store answers with to
the record's row; the site shows the picture by that URL. The store is
connected to the API project alone, which is what gives it
`BLOB_READ_WRITE_TOKEN`: the site only reads, and the admin uploads through
the API. The files of the content are kept in the same store, under
`content/`, each uploaded through the API as the pictures are, and read
by the URL its document's row holds. A `pnpm dev` with no token keeps the
pictures and the files in the API's own `.data` instead, and serves them
itself.

## Setup

Terraform 1.10 or later, two tokens in the environment, and the Google
OAuth client the admin signs in through, in `terraform.tfvars`:

```sh
export VERCEL_API_TOKEN=...   # vercel.com/account/tokens, scoped to the team
export NEON_API_KEY=...       # console.neon.tech, Account settings → API keys
```

Then, from this directory:

```sh
cp terraform.tfvars.example terraform.tfvars   # the OAuth client, and any custom domains
terraform init
terraform plan
terraform apply
```

The first apply adopts the existing Vercel project (`imports.tf`) rather
than creating another, so its plan shows the web project as an import with
changes, and everything else as new. Read the changes to the web project
before applying: they are the difference between the dashboard and this
file, and the file wins.

The Vercel token must belong to the team, and Neon's key to the account or
organization that will own the project (`neon_org_id`).

## Tests

```sh
terraform test      # or: make infra-test, from the root
```

The tests run the configuration against mock providers, so they need no
tokens and touch nothing: Neon, Postgres and Vercel are stand-ins that
accept every resource and invent the values a real one would compute,
and the imported web project is overridden the same way. What they check
is the shape of the deployment rather than the providers: that the groups
cannot log in and the API's user is a member of both and inherits neither,
that its connection string names it over the direct host and carries
nothing of the owner's, that each project sits at its app's directory and
deploys `main`, that the site and the admin are told where the API is and
hold no secret, that the secrets are the API's alone, and that the
pictures' store is public and the API's alone to write.

## State

State is a local `terraform.tfstate` until a backend is chosen, and it
holds every secret here, the database passwords among them. It is
gitignored. Before a second person or a CI job runs this, move it to a
backend: HCP Terraform is free for a small team, or any S3-compatible
bucket. Uncomment and fill in the `backend` block in `versions.tf`, then
`terraform init -migrate-state`.

## Previews

Every variable here is set for preview deployments as it is for
production, so a preview of the site or the admin asks the production API,
and a preview of the API connects to the production database. A preview of
the admin can therefore write production content, once signed in. Neon
branches would give each preview its own copy, but that needs a step per
deployment, which Terraform does not take; it is a workflow in
`.github/workflows/preview.yml`, when it is wanted. Until then, drop
`"preview"` from the `target` of the secrets in `vercel.tf` to deny a
preview of the API its database altogether.
