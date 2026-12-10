# @bbf/sdk

A typed client of the church's API, built with
[openapi-press](https://github.com/zoobzio/openapi-press) from the types of
the OpenAPI document that [`@bbf/operations`](../operations) builds and
exports. It is framework-free:
it knows the shape of the API and how a call to it should behave, and whoever
uses it says where the API is.

```ts
import { createSdk } from "@bbf/sdk";
import { NotFoundError } from "openapi-press/error";

const sdk = createSdk({ baseUrl: "/api" });

const staff = await sdk.web.staff();
const sermons = await sdk.web.sermons.list({ query: { limit: 3 } });
const person = await sdk.people.get(7);

await sdk.people.avatar.upload(7, { body: { file } });

try {
  await sdk.events.get(404);
} catch (error) {
  if (error instanceof NotFoundError) error.code; // "event_not_found"
}
```

`createSdk` is the default export too, which is what
[`@openapi-press/nuxt`](https://github.com/zoobzio/openapi-press) registers
a client from: the [`@bbf/nuxt`](../../integrations/nuxt) layer names this
package as its `api` client, and an app asks for it with `usePress("api")`.

The parameters of a path are the arguments of a call, in order, and its
query and body are the options after them, all typed by the document. A
call answers with what the endpoint answers with and throws for anything
else: an `HttpError` of the status for a response, with the problem's
`code` to branch on, and a `TransportError` for a request that got none.

## The namespaces

One for each part of the API, with the same verbs throughout: `list` and
`get` read, `create` adds, `update` writes metadata, `write` writes what is
written, `remove` deletes.

| Namespace  | Calls                                                                                                                                                                                                                                         |
| ---------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `people`   | `list` `create` `get` `update` `remove` `writeBio`, `avatar.upload` `avatar.remove`                                                                                                                                                           |
| `events`   | `list` `held` `create` `get` `update` `remove` `writeBody`, `image.upload` `image.remove`                                                                                                                                                     |
| `sermons`  | `list` `get` `sync`                                                                                                                                                                                                                           |
| `content`  | `get` `create` `upload` `update` `write` `remove`, each on the `path` of its query                                                                                                                                                            |
| `site`     | `about` and `connect`, each `get` `update` `writeBody`                                                                                                                                                                                        |
| `pages`    | `tree` `search` `create` `get` `update` `remove` `write` `publish` `unpublish` `move`                                                                                                                                                         |
| `settings` | `appearance.get` `appearance.update`                                                                                                                                                                                                          |
| `views`    | `list` `save` `remove`                                                                                                                                                                                                                        |
| `users`    | `list` `create` `get` `update` `remove` `disable` `enable` `setMeta`, `identities.*`, `roles.*`, `scopes.*`                                                                                                                                   |
| `roles`    | `list` `save` `remove`, `scopes.grant` `scopes.revoke`                                                                                                                                                                                        |
| `web`      | `appearance` `staff`, `events.list` `events.get`, `sermons.list` `sermons.get`, `site.about` `site.connect`, `pages.tree` `pages.get` `pages.drawn`, `blocks.answer`, `content.get` `content.file`: what the site reads, with no caller asked |

## Reliability

Every endpoint is declared with the reliability of its kind, in
[`src/utils.ts`](src/utils.ts), and a client cannot be made without it. Nothing
of it asks anything of the config.

| Kind   | Endpoints                                        | Shared in flight | Retried                     | Each attempt |
| ------ | ------------------------------------------------ | ---------------- | --------------------------- | ------------ |
| read   | every `GET`, `pages.search`, `web.blocks.answer` | yes              | twice, after 200 and 400 ms | 10 s         |
| write  | every other endpoint                             | no               | no                          | 15 s         |
| upload | those that take a form                           | no               | no                          | 60 s         |
| sync   | `sermons.sync`                                   | no               | no                          | 120 s        |

- **A read is retried** when the API answered a 5xx or a 429, was not
  reached, or ran out of time. A 4xx is an answer, and is thrown at once.
- **A write is sent once.** A request that failed may still have been
  applied, and the SDK does not guess. Whoever calls it decides whether to
  send it again, and may wrap the call with a `withRetry` of openapi-press
  through its `.with`.
- **A time limit cancels the request.** The call is aborted when its time
  runs out, and a `signal` in the options of a call cancels it too.
- **An upload is sent as a form.** The document says its body is
  `multipart/form-data`, and its descriptor says so too: an upload takes
  `{ body: { file } }` with the file a `File` or a `Blob`, or a `FormData`
  made ahead.

What is not here is left to whoever makes the client, because the SDK
cannot know it: nothing is cached, there is no circuit breaker, and a 401 is thrown and not recovered
from, since a session of the admin is restored by signing in again.

The session is a cookie. A browser on the API's own origin sends it by
itself; anywhere else, give the client a `fetch` that does, or the `headers`
that carry it.

## Layout

```
src/
  index.ts           what the package exports
  factory.ts         createSdk: the namespaces, each endpoint declared with its kind
  constants.ts       the time limits, and the media type of an upload
  types.ts           the client, its config, and the types of the document
  utils.ts           the wrappers of each kind
tests/               the client against the document, over a fetch of the tests
```

The package has no build of its own: its types are
`@bbf/operations/openapi`, so it is as current as the last build of the
API.

## Scripts

- `pnpm typecheck`: fails for an endpoint of the tree the document no
  longer has.
- `pnpm test`: fails for an endpoint of the document the tree does not
  have, and runs the reliability over a `fetch` of the tests.
