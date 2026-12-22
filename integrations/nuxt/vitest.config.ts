import { defineConfig } from "vitest/config";
import vue from "@vitejs/plugin-vue";
import { fileURLToPath } from "node:url";

const r = (p: string) => fileURLToPath(new URL(p, import.meta.url));

export default defineConfig({
  plugins: [vue()],
  resolve: {
    alias: {
      "#imports": r("./testing/imports.ts"),
      "#app": r("./testing/imports.ts"),
      "#datasets": r("./testing/datasets.ts"),
      "#components": r("./testing/components.ts"),
      "#layers/bbf": r("."),
      "@bbf/nuxt/testing": r("./testing"),
    },
  },
  test: {
    environment: "happy-dom",
    pool: "vmThreads",
    include: ["tests/**/*.test.ts"],
    fsModuleCache: true,
    setupFiles: ["tests/setup.ts"],
    coverage: {
      include: ["app/**/*.{ts,vue}", "testing/**/*.ts"],
      reportsDirectory: ".coverage",
    },
  },
});
