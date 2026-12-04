import { defineNuxtConfig } from "nuxt/config";

export default defineNuxtConfig({
  compatibilityDate: "2026-08-19",

  extends: ["@bbf/nuxt"],

  modules: ["@letters-patent/nuxt"],

  // The sign-in is the API's: the module sends `/api/auth` on to it, so the
  // session cookie is this app's own. `NUXT_LETTERS_PATENT_ORIGIN` names
  // where a deployment's API is, beside `NUXT_PRESS_CLIENTS_API_HOST`.
  lettersPatent: { preset: "@bbf/patents", origin: "http://localhost:3002" },

  devServer: { port: 3001 },

  // The admin reads and writes through the API, and holds no database.
  bezoar: false,

  routeRules: {
    "/": { redirect: { to: "/people", statusCode: 302 } },
  },

  app: {
    head: {
      titleTemplate: "%s · BBF Admin",
      meta: [{ name: "robots", content: "noindex, nofollow" }],
    },
  },
});
