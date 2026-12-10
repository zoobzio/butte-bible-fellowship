import type { paths } from "@bbf/operations/openapi";

import { definePress } from "openapi-press";

import { read, search, write, upload, sync } from "./utils";
import { FORM } from "./constants";

const { op, client } = definePress<paths>();

/**
 * Makes a client of the church's API. The config says where the API is and
 * how to reach it, and nothing else is asked:
 *
 * ```ts
 * const sdk = createSdk({ baseUrl: "/api" });
 * const person = await sdk.people.get(1);
 * const staff = await sdk.web.staff();
 * ```
 *
 * A call answers with what the endpoint answers with, and throws an error
 * of `openapi-press/error` for anything else.
 */
export const createSdk = client({
  people: {
    list: op("get", "/people").with(...read),
    create: op("post", "/people").with(...write),
    get: op("get", "/people/{id}").with(...read),
    update: op("put", "/people/{id}").with(...write),
    remove: op("delete", "/people/{id}").with(...write),
    writeBio: op("patch", "/people/{id}/bio").with(...write),
    avatar: {
      upload: op("patch", "/people/{id}/avatar", FORM).with(...upload),
      remove: op("delete", "/people/{id}/avatar").with(...write),
    },
  },
  events: {
    list: op("get", "/events").with(...read),
    held: op("get", "/events/held").with(...read),
    create: op("post", "/events").with(...write),
    get: op("get", "/events/{id}").with(...read),
    update: op("put", "/events/{id}").with(...write),
    remove: op("delete", "/events/{id}").with(...write),
    writeBody: op("patch", "/events/{id}/body").with(...write),
    image: {
      upload: op("patch", "/events/{id}/image", FORM).with(...upload),
      remove: op("delete", "/events/{id}/image").with(...write),
    },
  },
  sermons: {
    list: op("get", "/sermons").with(...read),
    get: op("get", "/sermons/{id}").with(...read),
    sync: op("post", "/sermons/sync").with(...sync),
  },
  /** One route: what it reads or writes is the `path` of the query. */
  content: {
    get: op("get", "/content").with(...read),
    create: op("post", "/content").with(...write),
    /** Uploads a file to the folder the `path` names. */
    upload: op("post", "/content/file", FORM).with(...upload),
    update: op("put", "/content").with(...write),
    /** Writes a document, or moves a document or a folder. */
    write: op("patch", "/content").with(...write),
    remove: op("delete", "/content").with(...write),
  },
  site: {
    about: {
      get: op("get", "/site/about").with(...read),
      update: op("put", "/site/about").with(...write),
      writeBody: op("patch", "/site/about/body").with(...write),
    },
    connect: {
      get: op("get", "/site/connect").with(...read),
      update: op("put", "/site/connect").with(...write),
      writeBody: op("patch", "/site/connect/body").with(...write),
    },
  },
  /** The pages of the site: a tree, each page holding the blocks it is made of. */
  pages: {
    tree: op("get", "/pages").with(...read),
    /** One branch of the tree, as the admin lists it: a read, with a body. */
    search: op("post", "/pages/search").with(...search),
    create: op("post", "/pages").with(...write),
    get: op("get", "/pages/{id}").with(...read),
    update: op("put", "/pages/{id}").with(...write),
    remove: op("delete", "/pages/{id}").with(...write),
    /** Writes the kind, config and blocks, whole, over a revision. */
    write: op("put", "/pages/{id}/content").with(...write),
    publish: op("put", "/pages/{id}/published").with(...write),
    unpublish: op("delete", "/pages/{id}/published").with(...write),
    move: op("put", "/pages/{id}/position").with(...write),
  },
  settings: {
    appearance: {
      get: op("get", "/settings/appearance").with(...read),
      update: op("put", "/settings/appearance").with(...write),
    },
  },
  /** The caller's own saved views of one of the admin's lists. */
  views: {
    list: op("get", "/views/{surface}").with(...read),
    save: op("put", "/views/{surface}/{id}").with(...write),
    remove: op("delete", "/views/{surface}/{id}").with(...write),
  },
  users: {
    list: op("get", "/users").with(...read),
    create: op("post", "/users").with(...write),
    get: op("get", "/users/{id}").with(...read),
    update: op("put", "/users/{id}").with(...write),
    remove: op("delete", "/users/{id}").with(...write),
    disable: op("put", "/users/{id}/disabled").with(...write),
    enable: op("delete", "/users/{id}/disabled").with(...write),
    setMeta: op("put", "/users/{id}/meta").with(...write),
    identities: {
      list: op("get", "/users/{id}/identities").with(...read),
      unlink: op("delete", "/users/{id}/identities").with(...write),
    },
    roles: {
      assign: op("put", "/users/{id}/roles/{role}").with(...write),
      take: op("delete", "/users/{id}/roles/{role}").with(...write),
    },
    scopes: {
      grant: op("put", "/users/{id}/scopes/{scope}").with(...write),
      revoke: op("delete", "/users/{id}/scopes/{scope}").with(...write),
    },
  },
  roles: {
    list: op("get", "/roles").with(...read),
    save: op("put", "/roles/{name}").with(...write),
    remove: op("delete", "/roles/{name}").with(...write),
    scopes: {
      grant: op("put", "/roles/{name}/scopes/{scope}").with(...write),
      revoke: op("delete", "/roles/{name}/scopes/{scope}").with(...write),
    },
  },
  /** What the site reads: what is published, with no caller asked for. */
  web: {
    appearance: op("get", "/web/appearance").with(...read),
    staff: op("get", "/web/staff").with(...read),
    events: {
      list: op("get", "/web/events").with(...read),
      get: op("get", "/web/events/{slug}").with(...read),
    },
    sermons: {
      list: op("get", "/web/sermons").with(...read),
      get: op("get", "/web/sermons/{slug}").with(...read),
    },
    /** The pages with a table of their own, each as the document the site renders. */
    site: {
      about: op("get", "/web/site/about").with(...read),
      connect: op("get", "/web/site/connect").with(...read),
    },
    /**
     * The pages that are on the site: their tree, the one at a path, and
     * the one at a path drawn, with what each of its blocks draws: all a
     * page of the site asks for.
     */
    pages: {
      tree: op("get", "/published/tree").with(...read),
      get: op("get", "/published/page").with(...read),
      drawn: op("get", "/web/page").with(...read),
    },
    /** One block, answered with what its renderer draws. */
    blocks: {
      answer: op("post", "/web/blocks").with(...search),
    },
    /**
     * A page written in the admin, by its slug, as the document the site
     * renders, and a file of the content, by the `path` of its query, as
     * where its store keeps it.
     */
    content: {
      get: op("get", "/web/content/{slug}").with(...read),
      file: op("get", "/web/file").with(...read),
    },
  },
});

/**
 * The same factory, as the default export: what `@openapi-press/nuxt`
 * registers a client from, by the name of this package.
 */
export default createSdk;
