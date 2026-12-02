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
    servers: [{ url: "/api" }],
    components: {
      securitySchemes: {
        session: { type: "apiKey", in: "cookie", name: "letters-patent" },
      },
    },
  },
});
