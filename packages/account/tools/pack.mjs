#!/usr/bin/env node
// @ts-check
import { build } from "esbuild";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { CATALOG_LANGUAGES } from "../../i18n/tools/catalogs.mjs";

/**
 * Builds a paid course pack (docs/pro-content.md):
 *
 *   node packages/account/tools/pack.mjs pro/packs/<app>/<course>
 *
 * The folder holds `src/index.ts`, which exports `levels`, the translations in `src/locales` and a
 * tsconfig.json. The result is one module, `pro/dist/packs/<app>/<course>.js`, that the app loads
 * from the account API (packages/account/src/proPack.ts).
 */

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "..", "..");

/** @param {string} message @returns {never} */
function fail(message) {
    console.error(message);
    process.exit(1);
}

const [folder] = process.argv.slice(2);
if (!folder) fail("Name a pack folder, e.g. pro/packs/rust/pro.");
const pack = path.resolve(folder);
const course = path.basename(pack);
const app = path.basename(path.dirname(pack));
const out = path.join(pack, "..", "..", "..", "dist", "packs", app, `${course}.js`);

const entry = [
    `import { levels } from "./src/index";`,
    ...CATALOG_LANGUAGES.map((language, index) => `import c${index} from "./src/locales/${language}.json";`),
    `const texts = { ${CATALOG_LANGUAGES.map((language, index) => `${JSON.stringify(language)}: c${index}.text`).join(", ")} };`,
    `export default { format: 1, app: ${JSON.stringify(app)}, course: ${JSON.stringify(course)}, levels, texts };`,
].join("\n");

await build({
    stdin: { contents: entry, resolveDir: pack, loader: "ts" },
    absWorkingDir: root,
    bundle: true,
    format: "esm",
    platform: "browser",
    target: "es2020",
    tsconfig: path.join(pack, "tsconfig.json"),
    minify: true,
    charset: "utf8",
    legalComments: "none",
    outfile: out,
    logLevel: "warning",
});

// Load what was written, as the app will, and refuse a pack that would not fill its stubs.
const built = fs.readFileSync(out, "utf8");
const { default: result } = await import(`data:text/javascript;base64,${Buffer.from(built).toString("base64")}`);
for (const level of result.levels) {
    if (!level.id || !level.lesson?.length || !level.tasks?.length) fail(`Level "${level.id}" has no lesson or tasks.`);
}
if (result.levels.length === 0) fail("The pack has no levels.");

console.log(
    `${path.relative(root, out)}: ${result.levels.length} levels, ${(Buffer.byteLength(built) / 1024).toFixed(0)} KB`,
);
