import { enableAutoUnmount } from "@vue/test-utils";
import { afterEach, beforeEach } from "vitest";
import {
  clearAppConfig,
  clearLocale,
  clearNuxtStateRegistry,
  clearRouter,
  clearUntheme,
  setRoutePath,
  useHead,
} from "@bbf/nuxt/testing/imports";

beforeEach(() => {
  clearNuxtStateRegistry();
  clearAppConfig();
  clearLocale();
  clearUntheme();
  clearRouter();
  setRoutePath("/");
  useHead.mockClear();
});

enableAutoUnmount(afterEach);
