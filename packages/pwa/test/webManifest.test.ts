import { describe, expect, it } from "vitest";

import { buildWebManifest } from "../src/client/webManifest";

const options = {
    name: "Rust Mastery – Learn Rust Through Play",
    shortName: "Rust Mastery",
    description: "Learn Rust.",
    background: "#161210",
    shortcuts: [{ name: "Courses", description: "Pick up where you left off", path: "#courses" }],
};

describe("buildWebManifest", () => {
    it("puts every URL under the base path", () => {
        const manifest = buildWebManifest("/rust", options);
        expect(manifest.id).toBe("/rust/");
        expect(manifest.start_url).toBe("/rust/");
        expect(manifest.scope).toBe("/rust/");
        expect(manifest.icons?.map(icon => icon.src)).toEqual([
            "/rust/icon-192.png",
            "/rust/icon-512.png",
            "/rust/icon-maskable-512.png",
        ]);
        expect(manifest.shortcuts?.[0]?.url).toBe("/rust/#courses");
    });

    it("works at the root of a domain and without shortcuts", () => {
        const manifest = buildWebManifest("", { ...options, shortcuts: undefined });
        expect(manifest.start_url).toBe("/");
        expect(manifest.shortcuts).toEqual([]);
        expect(manifest.theme_color).toBe("#161210");
    });
});
