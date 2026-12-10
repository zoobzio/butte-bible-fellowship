// Lists the assets, for whoever shows them without reading the folder:
// `.output/manifest.json`, every file under `src` by its path there, which
// is its URL on the site, with its size and its media type, and when the
// list was made. The admin's content shows them from it, read-only.
import { mkdir, readdir, stat, writeFile } from "node:fs/promises";
import { extname, relative, sep } from "node:path";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("..", import.meta.url));
const source = `${root}src`;
const output = `${root}.output`;

/** The media type of each kind of file the assets hold, by its extension. */
const TYPES = {
  ".avif": "image/avif",
  ".css": "text/css",
  ".gif": "image/gif",
  ".ico": "image/x-icon",
  ".jpeg": "image/jpeg",
  ".jpg": "image/jpeg",
  ".json": "application/json",
  ".mp3": "audio/mpeg",
  ".mp4": "video/mp4",
  ".pdf": "application/pdf",
  ".png": "image/png",
  ".svg": "image/svg+xml",
  ".txt": "text/plain",
  ".webp": "image/webp",
  ".woff": "font/woff",
  ".woff2": "font/woff2",
  ".xml": "application/xml",
};

const entries = await readdir(source, { recursive: true, withFileTypes: true });
const files = await Promise.all(
  entries
    .filter((entry) => entry.isFile())
    .map(async (entry) => {
      const file = `${entry.parentPath}${sep}${entry.name}`;
      return {
        path: relative(source, file).split(sep).join("/"),
        size: (await stat(file)).size,
        mime:
          TYPES[extname(entry.name).toLowerCase()] ??
          "application/octet-stream",
      };
    }),
);
files.sort((one, other) => (one.path < other.path ? -1 : 1));

await mkdir(output, { recursive: true });
await writeFile(
  `${output}/manifest.json`,
  `${JSON.stringify({ at: new Date().toISOString(), files }, null, 2)}\n`,
);
