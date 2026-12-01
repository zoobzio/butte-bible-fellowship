import { fuzzystrmatch } from "@electric-sql/pglite/contrib/fuzzystrmatch";
import { pg_trgm } from "@electric-sql/pglite/contrib/pg_trgm";
import { defineConfig } from "@bezoar/kit";

export default defineConfig({
  // The users of the admin, how each signs in and what each may do, and
  // the saved views of its lists: tables and queries the preset brings.
  presets: ["@zoobzio/database"],
  outDir: ".output",
  database: { extensions: { fuzzystrmatch, pg_trgm } },
});
