# @bbf/patents

The admin's authorization contract as a
[letters-patent](https://github.com/zoobzio/letters-patent) config, built by
`@letters-patent/kit` into typed scope and role vocabularies, a manifest,
and the issuer's endpoints and capabilities.

## Layout

```
patent.config.ts          names the preset, points at the documents; describes each scope and role
src/resource.json         Protected Resource Metadata (RFC 9728): the admin's own scopes
src/claims.json           OIDC claims request (Core §5.5): the user's claims and roles
src/issuers/google.json   Google's discovery document, vendored
.output/                  the kit's output (generated, not committed)
```

The contract extends the preset of
[`@zoobzio/patents`](https://github.com/zoobzio/foundation/tree/main/packages/patents),
which brings the scopes the endpoints of `@zoobzio/operations` check
(`users:*`, `roles:*`) and the claims a user is known by (`email`,
`email_verified`, `name`, `picture`), each with a description. The build is
flat: the preset's scopes come first in `Scope`, the manifest and the built
`resource.json`, then the admin's own.

The admin's own scopes follow its records (`content:*`, `events:*`, `people:*`, `sermons:*`, `settings:*`, `site:*`), and `views:*` is each user's own saved views of the admin's lists; `email` is made essential, since a user is invited by it; `user_id` is the id of the user's own row, which the bridge fills and the API names its caller by; roles
are `admin` and `editor`, the same two the roles seed of `@bbf/database`
writes, with the scopes each grants. The admin reads a user's roles and scopes from there. Google publishes no `roles` claim, so the build warns that the
admin must supply roles from its own records. The `resource` URL is a
placeholder until the admin has a domain.

## Exports

- `@bbf/patents`: `type Scope`, `type Role`, `scopes`, `roles`, `isScope`, `isRole`.
- `@bbf/patents/config`: the `contract`, and the `Contract` and `User` types.
- `@bbf/patents/manifest`: each scope, role and claim with a name and description.
- `@bbf/patents/issuers`, `@bbf/patents/issuers/google`: the issuer modules.
- `@bbf/patents/resource.json`: the built metadata, with the preset's scopes beside the admin's own, to serve at `/.well-known/oauth-protected-resource`.

## Scripts

- `pnpm build`: writes `.output/`. It also runs on install via `prepare`.
- `pnpm test`: checks the built modules against the documents.
