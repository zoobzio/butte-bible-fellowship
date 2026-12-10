// Builds the CDN as a Vercel Function, in the layout of Vercel's Build
// Output API: `.vercel/output`, which a deployment takes as it is. The
// function is one bundle of `src/function.ts` with everything it imports,
// and beside it the site's assets, each at its path, as `@bbf/assets`
// has them: what the function serves where the content has no file.
import { cp, mkdir, rm, writeFile } from "node:fs/promises";
import { dirname } from "node:path";
import { fileURLToPath } from "node:url";

import { build } from "esbuild";

const root = fileURLToPath(new URL("..", import.meta.url));
const output = `${root}.vercel/output`;
const func = `${output}/functions/index.func`;
const assets = `${dirname(fileURLToPath(import.meta.resolve("@bbf/assets/package.json")))}/src`;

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
  // What is bundled of CommonJS asks for `require`, which a module has not.
  banner: {
    js: 'import { createRequire as __createRequire } from "node:module";\nconst require = __createRequire(import.meta.url);',
  },
  logLevel: "info",
});

await cp(assets, `${func}/assets`, { recursive: true });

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

// Every request is the function's. The assets are no static files of the
// deployment, which would be served ahead of it: a file of the content
// stands over the asset of its path, so the function is asked first.
await writeFile(
  `${output}/config.json`,
  JSON.stringify(
    { version: 3, routes: [{ src: "/(.*)", dest: "/index" }] },
    null,
    2,
  ),
);
