import { describe, expect, it, vi } from "vitest";

import { checkForUpdate, isNewerDeploy, VERSION_URL } from "~/lib/updateCheck";

describe("isNewerDeploy", () => {
    it("is true only when the live build id differs from this page's", () => {
        expect(isNewerDeploy("abc", { buildId: "def" })).toBe(true);
        expect(isNewerDeploy("abc", { buildId: "abc" })).toBe(false);
    });

    it("never fires for builds that cannot be compared or answers that make no sense", () => {
        expect(isNewerDeploy("local", { buildId: "def" })).toBe(false);
        expect(isNewerDeploy(undefined, { buildId: "def" })).toBe(false);
        expect(isNewerDeploy("abc", { buildId: "local" })).toBe(false);
        expect(isNewerDeploy("abc", { buildId: "" })).toBe(false);
        expect(isNewerDeploy("abc", null)).toBe(false);
        expect(isNewerDeploy("abc", "def")).toBe(false);
        expect(isNewerDeploy("abc", { buildId: 7 })).toBe(false);
    });
});

describe("checkForUpdate", () => {
    it("asks for version.json past every cache", async () => {
        const fetcher = vi.fn(async () => new Response(JSON.stringify({ buildId: "new" })));
        await expect(checkForUpdate("old", fetcher as unknown as typeof fetch)).resolves.toBe(true);
        expect(fetcher).toHaveBeenCalledWith(VERSION_URL, { cache: "no-store" });
    });

    it("stays quiet when offline, mid-deploy or answered with an error", async () => {
        const offline = vi.fn(async () => {
            throw new TypeError("Failed to fetch");
        });
        await expect(checkForUpdate("old", offline as unknown as typeof fetch)).resolves.toBe(false);
        const missing = vi.fn(async () => new Response("Not found", { status: 404 }));
        await expect(checkForUpdate("old", missing as unknown as typeof fetch)).resolves.toBe(false);
        const html = vi.fn(async () => new Response("<!doctype html>"));
        await expect(checkForUpdate("old", html as unknown as typeof fetch)).resolves.toBe(false);
    });
});
