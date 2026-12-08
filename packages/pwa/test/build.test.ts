// @vitest-environment node
import { mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";

import { buildServiceWorker } from "../src/build/build.mjs";

let root: string | undefined;
afterEach(async () => {
    if (root) await rm(root, { recursive: true, force: true });
    root = undefined;
});

async function fakeApp() {
    root = await mkdtemp(join(tmpdir(), "pwa-build-"));
    const out = join(root, "out");
    await mkdir(join(out, "_next/static/chunks"), { recursive: true });
    await mkdir(join(out, "levels/one"), { recursive: true });
    await writeFile(join(out, "index.html"), "<html>home</html>");
    await writeFile(join(out, "404.html"), "<html>404</html>");
    await writeFile(join(out, "levels/one/index.html"), "<html>one</html>");
    await writeFile(join(out, "_next/static/chunks/app.js"), "console.log(1)");
    await writeFile(join(out, "version.json"), '{"buildId":"x"}');
    await writeFile(join(out, "robots.txt"), "User-agent: *");
    return root;
}

describe("buildServiceWorker", () => {
    it("writes out/sw.js for the app, under its base path, without files the app never needs", async () => {
        const appRoot = await fakeApp();
        await buildServiceWorker({
            appRoot,
            appId: "rust",
            appName: "Rust Mastery",
            basePathVariable: "RUST_MASTERY_BASE_PATH",
            buildId: "abc123",
            env: { RUST_MASTERY_BASE_PATH: "/rust" },
        });
        const worker = await readFile(join(appRoot, "out/sw.js"), "utf8");
        expect(worker).toContain('"rust"');
        expect(worker).toContain('"abc123"');
        expect(worker).toContain("/rust/levels/one/");
        expect(worker).toContain("/rust/_next/static/chunks/app.js");
        expect(worker).not.toContain("version.json");
        expect(worker).not.toContain("robots.txt");
        expect(worker).not.toMatch(/pyodide/i);
    });

    it("fails clearly when there is no export", async () => {
        root = await mkdtemp(join(tmpdir(), "pwa-build-"));
        await expect(
            buildServiceWorker({ appRoot: root, appId: "rust", appName: "Rust", basePathVariable: "X", buildId: "a" }),
        ).rejects.toThrow(/No static export/);
    });
});
