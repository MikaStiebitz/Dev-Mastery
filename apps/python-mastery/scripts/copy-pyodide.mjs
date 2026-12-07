// Copies the Pyodide runtime from node_modules into public/pyodide/, so the site serves Python from
// its own origin (no CDN, no CORS, works behind the hub's route) and `next build` exports it to
// out/pyodide/. Runs before `dev` and `build` (the "predev" and "prebuild" scripts).
//
// The files are not committed (.gitignore) and not precached by the service worker (about 12 MB):
// the worker keeps them in a cache of their own the first time Python runs (scripts/pwa/sw-template.js).

import { copyFile, mkdir, readFile, writeFile } from "node:fs/promises";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

/** What the page needs to start Pyodide; everything else in the package (maps, typings) stays out. */
export const PYODIDE_FILES = ["pyodide.mjs", "pyodide.asm.js", "pyodide.asm.wasm", "python_stdlib.zip", "pyodide-lock.json"];

const root = fileURLToPath(new URL("..", import.meta.url));
const target = join(root, "public", "pyodide");

const require = createRequire(import.meta.url);
const packageDirectory = dirname(require.resolve("pyodide/package.json"));
const { version } = JSON.parse(await readFile(join(packageDirectory, "package.json"), "utf8"));

await mkdir(target, { recursive: true });
for (const file of PYODIDE_FILES) {
    await copyFile(join(packageDirectory, file), join(target, file));
}
// Names the service worker's Pyodide cache, so a new version never reuses an old one's files.
await writeFile(join(target, "VERSION"), `${version}\n`);
console.log(`✓ Pyodide ${version} copied to public/pyodide (${PYODIDE_FILES.length} files)`);
