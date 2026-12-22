import { fileURLToPath } from "node:url";

import { defineNuxtConfig } from "nuxt/config";

const assets = fileURLToPath(
  new URL("src", import.meta.resolve("@bbf/assets/package.json")),
);

export default defineNuxtConfig({
  compatibilityDate: "2026-08-19",

  $meta: { name: "bbf" },

  extends: ["@zoobzio/nuxt"],

  modules: [
    "@nuxt/fonts",
    "@icon-sheets/nuxt",
    "@untheme/nuxt",
    "@prosary/nuxt",
    "@openapi-press/nuxt",
  ],

  imports: { autoImport: false },

  // The datasets are the layer's, so the site and the admin, which draws
  // a page as the site does, are built with the same ones.
  datasets: { dir: fileURLToPath(new URL("datasets", import.meta.url)) },

  components: { dirs: [] },

  iconSheets: { preset: "@bbf/icons" },

  untheme: { preset: "@bbf/theme" },

  prosary: { build: "@bbf/prose" },

  // @openapi-press/nuxt 0.1.3 declares its keys of the runtime config a
  // second time, over the declaration Nuxt writes from the config itself.
  // TypeScript then drops every other key of the public config, the
  // channel below among them, to `unknown`. Nuxt's own declaration types
  // the module's keys already, so the module's is left out of its types.
  hooks: {
    "app:templates": (app) => {
      for (const template of app.templates) {
        if (template.filename !== "types/openapi-press.d.ts") continue;
        const written = template.getContents;
        if (written === undefined) continue;
        template.getContents = async (data) =>
          (await written(data))
            .split("\n")
            .filter((line) => !line.startsWith('declare module "nuxt/schema"'))
            .join("\n");
      }
    },
  },

  // The church's API, as `usePress("api")`: the client of `@bbf/sdk`, and
  // all an app reads or writes of the church's records: no app holds a
  // database. The browser asks for it under `/api` of the app, which sends
  // each request on; the server asks the API itself, with the cookie of
  // the request.
  // `NUXT_PRESS_CLIENTS_API_HOST` names where a deployment's API is.
  press: {
    clients: {
      api: {
        client: "@bbf/sdk",
        host: "http://localhost:3002/api",
        prefix: "/api",
      },
    },
  },

  // The church's YouTube channel, by its id: where the site sends a
  // reader for every recording, and what the admin syncs the sermons from.
  runtimeConfig: {
    public: {
      youtube: { channel: "UCCVz4wFgCBmw-Iwyz61OPng" },
    },
  },

  fonts: {
    families: [
      {
        name: "Newsreader",
        provider: "google",
        preload: true,
        weights: [400, 500],
        styles: ["normal", "italic"],
        subsets: ["latin"],
      },
      {
        name: "Work Sans",
        provider: "google",
        preload: true,
        weights: [400, 500, 700],
        styles: ["normal", "italic"],
        subsets: ["latin"],
      },
    ],
  },

  css: [fileURLToPath(import.meta.resolve("@bbf/assets/css/index.css"))],

  nitro: {
    publicAssets: [{ dir: assets }],
  },

  routeRules: {
    "/_nuxt/**": {
      headers: { "cache-control": "public, max-age=31536000, immutable" },
    },
    "/_fonts/**": {
      headers: { "cache-control": "public, max-age=31536000, immutable" },
    },
  },

  app: {
    head: {
      meta: [
        { name: "viewport", content: "width=device-width, initial-scale=1" },
      ],
    },
  },
});
