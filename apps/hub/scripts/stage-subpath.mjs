// Puts a game's static export where its hub Worker serves it: out/ -> <dest>/<prefix>/, plus a
// _headers file at <dest>/ with the game's cache rules under that prefix.
//
//   node apps/hub/scripts/stage-subpath.mjs <app dir> <prefix>
//   node apps/hub/scripts/stage-subpath.mjs apps/sql-mastery sql   ->  apps/sql-mastery/hub-dist/sql/...
//
// Why: under the hub, a game is its own assets-only Worker on the route devmastery.org/<prefix>/*.
// Workers static assets look a request path up as is, so /sql/levels/where/ must be the file
// sql/levels/where/index.html in the uploaded folder. The game was built with basePath /<prefix>, so
// every URL inside it already carries the prefix; only the files have to move one folder down.
//
// The game's own public/_headers (written for the root of its domain) and GitHub Pages files are
// dropped; the _headers written here is the only one Cloudflare reads (it must sit at the root).

import { cp, rm, stat, writeFile } from "node:fs/promises";
import { join, resolve } from "node:path";

/**
 * The `_headers` file for a game staged under `/<prefix>`.
 *
 * @param {string} prefix e.g. "sql", without slashes
 * @param {{ indexable?: boolean }} [options] `indexable`: the app has no domain of its own, so this copy
 *     is its only home and search engines may index it (Python Mastery). Default: noindex.
 * @returns {string}
 */
export function hubHeaders(prefix, { indexable = false } = {}) {
    const base = `/${prefix}`;
    return `# Written by apps/hub/scripts/stage-subpath.mjs for the copy served at devmastery.org${base}/.
# Hashed file names, but revalidated (a cheap 304): Cloudflare puts these headers on the 404 page
# too, and a long max-age kept a 404 seen mid-deploy in the browser for a year.
${base}/_next/static/*
  Cache-Control: public, max-age=0, must-revalidate

# The service worker and the manifest are re-checked on every visit, so a deploy reaches installed apps.
${base}/sw.js
  Cache-Control: no-cache
${base}/manifest.webmanifest
  Cache-Control: no-cache

${indexable ? "# This app has no domain of its own, so this copy is its home and stays indexable." : "# The copy is not indexed: search engines should send people to the game's own domain, which is the\n# canonical home of every page (SQL Mastery's pages carry no canonical link that would say so)."}
${base}/*
${indexable ? "" : "  X-Robots-Tag: noindex\n"}  X-Content-Type-Options: nosniff
  Referrer-Policy: strict-origin-when-cross-origin
  Permissions-Policy: camera=(), microphone=(self), geolocation=()
`;
}

async function main() {
    const args = process.argv.slice(2);
    const indexable = args.includes("--indexable");
    const [appDir, rawPrefix] = args.filter(arg => !arg.startsWith("--"));
    const prefix = (rawPrefix ?? "").replace(/^\/+|\/+$/g, "");
    if (!appDir || !/^[a-z][a-z0-9-]*$/.test(prefix)) {
        console.error("usage: node apps/hub/scripts/stage-subpath.mjs <app dir> <prefix, e.g. sql> [--indexable]");
        process.exit(1);
    }
    const out = resolve(appDir, "out");
    const dest = resolve(appDir, "hub-dist");
    if (!(await stat(out).catch(() => null))?.isDirectory()) {
        console.error(`No static export at ${out}. Build the app with its basePath first.`);
        process.exit(1);
    }

    await rm(dest, { recursive: true, force: true });
    await cp(out, join(dest, prefix), { recursive: true });
    for (const stray of ["_headers", "CNAME", ".nojekyll"]) {
        await rm(join(dest, prefix, stray), { force: true });
    }
    await writeFile(join(dest, "_headers"), hubHeaders(prefix, { indexable }));
    console.log(`✓ ${out} staged at ${join(dest, prefix)} for devmastery.org/${prefix}/`);
}

// Run as a script, not when a test imports hubHeaders.
if (process.argv[1] && resolve(process.argv[1]) === resolve(new URL(import.meta.url).pathname)) {
    await main();
}
