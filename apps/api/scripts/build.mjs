// Builds the API as a Vercel Function, in the layout of Vercel's Build
// Output API: `.vercel/output`, which a deployment takes as it is. The
// function is one bundle of `src/function.ts` with everything it imports,
// the TypeScript sources of the workspace among them.
import { mkdir, rm, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";

import { build } from "esbuild";

const root = fileURLToPath(new URL("..", import.meta.url));
const output = `${root}.vercel/output`;
const func = `${output}/functions/index.func`;

await rm(output, { recursive: true, force: true });
await mkdir(func, { recursive: true });

await build({
  absWorkingDir: root,
  entryPoints: ["src/function.ts"],
  outfile: `${func}/index.mjs`,
  bundle: true,
  platform: "node",
  target: "node24",
  format: "esm",
  // The Postgres in the process is development's: the function imports it
  // only when it is the driver, and a deployment never makes it one.
  // `pg-native` is a driver `pg` looks for and does without.
  external: [
    "@bezoar/pglite",
    "@electric-sql/pglite",
    "@electric-sql/pglite/*",
    "pg-native",
  ],
  // What is bundled of CommonJS asks for `require`, which a module has not.
  banner: {
    js: 'import { createRequire as __createRequire } from "node:module";\nconst require = __createRequire(import.meta.url);',
  },
  logLevel: "info",
});

await writeFile(
  `${func}/.vc-config.json`,
  JSON.stringify(
    {
      runtime: "nodejs24.x",
      handler: "index.mjs",
      launcherType: "Nodejs",
      shouldAddHelpers: false,
      supportsResponseStreaming: true,
    },
    null,
    2,
  ),
);

// Every request is the function's: the app answers its own 404.
await writeFile(
  `${output}/config.json`,
  JSON.stringify(
    { version: 3, routes: [{ src: "/(.*)", dest: "/index" }] },
    null,
    2,
  ),
);
