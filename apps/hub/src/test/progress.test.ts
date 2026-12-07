import { describe, expect, it } from "vitest";

import { lastPlayed, readGitProgress, readSavedProgress, readSqlProgress } from "~/lib/progress";

describe("readGitProgress", () => {
    it("counts cleared levels across stages, once each, with the coins", () => {
        const raw = JSON.stringify({
            completedLevels: { Intro: [1, 2, 3, 3], Branches: [1] },
            coins: 140.7,
            lastSavedAt: "2026-12-01T10:00:00Z",
        });
        expect(readGitProgress(raw)).toEqual({ levels: 4, points: 140, at: Date.parse("2026-12-01T10:00:00Z") });
    });

    it("treats a fresh save (created on the first visit) as nothing played", () => {
        expect(
            readGitProgress(JSON.stringify({ completedLevels: {}, coins: 0, lastSavedAt: "2026-12-01T10:00:00Z" })),
        ).toBeNull();
    });

    it("survives what it does not understand", () => {
        for (const raw of [
            null,
            "",
            "{",
            "[]",
            "42",
            JSON.stringify({ completedLevels: [1, 2] }),
            JSON.stringify({ completedLevels: { Intro: ["x"] } }),
        ]) {
            expect(readGitProgress(raw)).toBeNull();
        }
        expect(readGitProgress(JSON.stringify({ completedLevels: { Intro: [1] }, coins: "lots" }))).toEqual({
            levels: 1,
            points: 0,
            at: 0,
        });
    });
});

describe("readSqlProgress", () => {
    it("counts levels and stars and keeps the latest completion time", () => {
        const raw = JSON.stringify({
            version: 1,
            levels: {
                "beginner/select": { stars: 3, at: "2026-12-06T10:00:00Z" },
                "beginner/where": { stars: 2, at: "2026-12-06T11:00:00Z" },
            },
        });
        expect(readSqlProgress(raw)).toEqual({ levels: 2, points: 5, at: Date.parse("2026-12-06T11:00:00Z") });
    });

    it("ignores malformed records and impossible stars", () => {
        const raw = JSON.stringify({ version: 1, levels: { a: "x", b: { stars: 9 }, c: { stars: 1 } } });
        expect(readSqlProgress(raw)).toEqual({ levels: 2, points: 1, at: 0 });
        expect(readSqlProgress(JSON.stringify({ version: 1, levels: {} }))).toBeNull();
        expect(readSqlProgress("nope")).toBeNull();
    });
});

describe("lastPlayed", () => {
    const git = { levels: 1, points: 0, at: 100 };
    const sql = { levels: 1, points: 3, at: 200 };

    it("picks the game with the newer save", () => {
        expect(lastPlayed({ git, sql })).toBe("sql");
        expect(lastPlayed({ git: { ...git, at: 300 }, sql })).toBe("git");
        expect(lastPlayed({ git, sql: null })).toBe("git");
        expect(lastPlayed({ git: null, sql })).toBe("sql");
        expect(lastPlayed({ git: null, sql: null })).toBeNull();
    });

    it("reads both saves from a storage, and a storage that throws reads as nothing", () => {
        const store = new Map([["sql-mastery-progress", JSON.stringify({ version: 1, levels: { a: { stars: 3 } } })]]);
        expect(readSavedProgress({ getItem: key => store.get(key) ?? null })).toEqual({
            git: null,
            sql: { levels: 1, points: 3, at: 0 },
        });
        expect(
            readSavedProgress({
                getItem: () => {
                    throw new Error("denied");
                },
            }),
        ).toEqual({ git: null, sql: null });
    });
});
