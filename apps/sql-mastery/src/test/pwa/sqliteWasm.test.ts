import { describe, expect, it } from "vitest";
import { buildPrecacheManifest, precacheDecision } from "../../../scripts/pwa/precache.js";

describe("SQLite WebAssembly offline", () => {
    // Next puts the engine's wasm under _next/static/media with a content hash; it is far over the
    // 256 KB budget for public assets, but no query runs without it.
    it("precaches the wasm build however large it is", () => {
        expect(precacheDecision({ path: "_next/static/media/sqlite3.7dcdf0d7.wasm", size: 879_084 })).toEqual({
            include: true,
        });
    });

    it("still keeps large loose files in public/ out of the install", () => {
        expect(precacheDecision({ path: "big-picture.png", size: 879_084 }).include).toBe(false);
    });

    it("lists the wasm under the basePath of a prefixed build", () => {
        const { entries } = buildPrecacheManifest(
            [{ path: "_next/static/media/sqlite3.7dcdf0d7.wasm", size: 879_084, hash: "h" }],
            "/preview",
        );
        expect(entries.map(entry => entry.url)).toEqual(["/preview/_next/static/media/sqlite3.7dcdf0d7.wasm"]);
    });
});
