import { defineNuxtConfig } from "nuxt/config";

import { locale as source, locales } from "@bbf/prose";

const translated = locales.filter((locale) => locale !== source);

export default defineNuxtConfig({
  compatibilityDate: "2026-08-19",

  extends: ["@bbf/nuxt"],

  // The layer's page header ships bare: this is the look it has here.
  css: ["~/assets/css/components/page-header.css"],

  routeRules: {
    "/calendar": { redirect: { to: "/events", statusCode: 301 } },
    ...Object.fromEntries(
      translated.flatMap((locale) => [
        [`/${locale}`, { redirect: { to: "/", statusCode: 301 } }],
        [`/${locale}/**`, { redirect: { to: "/**", statusCode: 301 } }],
      ]),
    ),
  },
});
