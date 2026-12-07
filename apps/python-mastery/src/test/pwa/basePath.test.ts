import { describe, expect, it } from "vitest";
import { normaliseBasePath, resolveBasePath } from "~/config/basePath.js";

describe("resolveBasePath", () => {
    it("serves from the root unless PYTHON_MASTERY_BASE_PATH asks for a prefix", () => {
        expect(resolveBasePath({})).toBe("");
        expect(resolveBasePath({ PYTHON_MASTERY_BASE_PATH: "" })).toBe("");
        expect(resolveBasePath({ PYTHON_MASTERY_BASE_PATH: "preview" })).toBe("/preview");
        expect(resolveBasePath({ PYTHON_MASTERY_BASE_PATH: "/preview/" })).toBe("/preview");
    });

    it("ignores GitHub Actions settings, which only matter for Git Mastery", () => {
        expect(resolveBasePath({ GITHUB_ACTIONS: "true", GITHUB_REPOSITORY: "someone/Dev-Mastery" })).toBe("");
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
