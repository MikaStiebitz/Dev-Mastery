#!/usr/bin/env node
// Opens every URL in src/content/inspiration.ts and prints its status. Exit code 1 if any fails.
// Usage: node scripts/check-links.mjs
import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";

const file = fileURLToPath(new URL("../src/content/inspiration.ts", import.meta.url));
const source = await readFile(file, "utf8");
const urls = [...source.matchAll(/url:\s*"(https:\/\/[^"]+)"/g)].map(match => match[1]);
if (urls.length === 0) {
    console.error("No urls found in", file);
    process.exit(1);
}

const HEADERS = { "user-agent": "Mozilla/5.0" };

async function check(url) {
    try {
        const response = await fetch(url, {
            redirect: "follow",
            headers: HEADERS,
            signal: AbortSignal.timeout(20_000),
        });
        await response.body?.cancel();
        return { url, ok: response.ok, status: response.status, final: response.url };
    } catch (error) {
        return {
            url,
            ok: false,
            status: "ERR",
            final: error instanceof Error ? (error.cause?.code ?? error.message) : String(error),
        };
    }
}

const results = [];
const queue = [...urls];
await Promise.all(
    Array.from({ length: 8 }, async () => {
        while (queue.length) results.push(await check(queue.shift()));
    }),
);

let failed = 0;
for (const url of urls) {
    const r = results.find(result => result.url === url);
    if (!r.ok) failed++;
    const moved = r.ok && r.final !== r.url ? `  -> ${r.final}` : "";
    console.log(`${r.ok ? "ok  " : "FAIL"} ${String(r.status).padEnd(3)} ${r.url}${r.ok ? moved : `  (${r.final})`}`);
}
console.log(`\n${urls.length - failed}/${urls.length} links ok`);
process.exit(failed ? 1 : 0);
