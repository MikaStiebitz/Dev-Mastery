import { describe, expect, it } from "vitest";
import { normaliseBasePath, resolveBasePath } from "../src/basePath.js";

describe("resolveBasePath", () => {
    it("serves from the root unless PYTHON_MASTERY_BASE_PATH asks for a prefix", () => {
        expect(resolveBasePath({}, "RUST_MASTERY_BASE_PATH")).toBe("");
        expect(resolveBasePath({ RUST_MASTERY_BASE_PATH: "" }, "RUST_MASTERY_BASE_PATH")).toBe("");
        expect(resolveBasePath({ RUST_MASTERY_BASE_PATH: "preview" }, "RUST_MASTERY_BASE_PATH")).toBe("/preview");
        expect(resolveBasePath({ RUST_MASTERY_BASE_PATH: "/preview/" }, "RUST_MASTERY_BASE_PATH")).toBe("/preview");
    });

    it("ignores GitHub Actions settings, which only matter for Git Mastery", () => {
        expect(resolveBasePath({ GITHUB_ACTIONS: "true", GITHUB_REPOSITORY: "someone/Dev-Mastery" }, "RUST_MASTERY_BASE_PATH")).toBe("");
    });
});

describe("normaliseBasePath", () => {
    it.each([
        [undefined, ""],
        ["", ""],
        ["/", ""],
        ["preview", "/preview"],
        ["/preview/", "/preview"],
        ["  /a/b/  ", "/a/b"],
    ])("turns %j into %j", (input, expected) => {
        expect(normaliseBasePath(input)).toBe(expected);
    });
});
