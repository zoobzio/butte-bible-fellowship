import { scopes } from "@bbf/patents";
import { defineConfig } from "@open-apiary/kit";

/**
 * The church's API, whole: what the admin reads and writes, and what the
 * site reads, from one source. `apiary build` takes it from the layout of
 * `src` and writes it to `.output`, which the package exports and
 * `apps/api` hosts.
 *
 * The preset is the layer under it: the users of the admin, their roles
 * and scopes, and the saved views of its lists. The scopes of every
 * endpoint bind to the session the admin signs in with, and are those of
 * `@bbf/patents`: the build fails for an endpoint, of the preset or of
 * `src`, that asks for one the contract does not name.
 */
export default defineConfig({
  presets: ["@zoobzio/operations"],
  outDir: ".output",
  security: "session",
  scopes: [...scopes],
  openapi: {
    info: {
      title: "Butte Bible Fellowship",
      description:
        "The church's records as the admin keeps them, and as the site reads them.",
    },
    servers: [{ url: "/api", description: "The API, beside whoever hosts it" }],
    tags: [
      {
        name: "people",
        description:
          "The people of the church, those who serve it and those who belong to it, and each one's photo.",
      },
      {
        name: "events",
        description:
          "The events of the church, held once or every week, and each one's picture.",
      },
      {
        name: "sermons",
        description:
          "The sermons preached at the church, added from its YouTube channel.",
      },
      {
        name: "content",
        description:
          "The pages written in the admin and the folders they are filed in, each addressed by its path.",
      },
      {
        name: "site",
        description:
          "The pages with a table of their own: the home page, About Us and the connect page.",
      },
      {
        name: "settings",
        description: "How the site looks over what its theme says.",
      },
      {
        name: "views",
        description:
          "The caller's saved views of the admin's lists: a named arrangement of one.",
      },
      {
        name: "users",
        description: "Who may sign in to the admin, and how they sign in.",
      },
      {
        name: "roles",
        description:
          "The roles of the admin and the scopes each grants, and what a user is given of either.",
      },
      {
        name: "web",
        description:
          "What the site reads: what is published of the church's records, with no caller asked for.",
      },
      {
        name: "upload",
        description:
          "An endpoint whose body is a form (`multipart/form-data`) and not JSON, with the image as its `file`. The document lists the body as JSON all the same.",
      },
    ],
    components: {
      securitySchemes: {
        session: {
          type: "apiKey",
          in: "cookie",
          name: "letters-patent",
          description:
            "The session of whoever signed in to the admin, as a sealed cookie. An endpoint names the scopes it asks of them.",
        },
      },
    },
  },
});
