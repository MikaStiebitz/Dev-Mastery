import { readLocalSnapshot } from "@mastery/app/hubProgress";
import { describe, expect, it } from "vitest";

import { lastPlayed, readSavedProgress } from "~/lib/progress";

const GIT = { key: "git-game-progress", format: "git" } as const;
const SQL = { key: "sql-mastery-progress", format: "levels" } as const;
const one = (raw: string | null) => ({ getItem: () => raw });
const readGitProgress = (raw: string | null) => readLocalSnapshot(GIT, one(raw));
const readSqlProgress = (raw: string | null) => readLocalSnapshot(SQL, one(raw));

describe("Git Mastery's save", () => {
    it("counts cleared levels across stages, once each, with the coins", () => {
        const raw = JSON.stringify({
            completedLevels: { Intro: [1, 2, 3, 3], Branches: [1] },
            coins: 140.7,
            lastSavedAt: "2026-12-01T10:00:00Z",
        });
        expect(readGitProgress(raw)).toEqual({
            levels: 4,
            points: 140,
            pointsKind: "coins",
            at: Date.parse("2026-12-01T10:00:00Z"),
        });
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
            pointsKind: "coins",
            at: 0,
        });
    });
});

describe("a level-based save (SQL Mastery and every framework app)", () => {
    it("counts levels and stars and keeps the latest completion time", () => {
        const raw = JSON.stringify({
            version: 1,
            levels: {
                "beginner/select": { stars: 3, at: "2026-12-06T10:00:00Z" },
                "beginner/where": { stars: 2, at: "2026-12-06T11:00:00Z" },
            },
        });
        expect(readSqlProgress(raw)).toEqual({
            levels: 2,
            points: 5,
            pointsKind: "stars",
            at: Date.parse("2026-12-06T11:00:00Z"),
        });
    });

    it("ignores malformed records and impossible stars", () => {
        const raw = JSON.stringify({ version: 1, levels: { a: "x", b: { stars: 9 }, c: { stars: 1 } } });
        expect(readSqlProgress(raw)).toEqual({ levels: 2, points: 1, pointsKind: "stars", at: 0 });
        expect(readSqlProgress(JSON.stringify({ version: 1, levels: {} }))).toBeNull();
        expect(readSqlProgress("nope")).toBeNull();
    });
});

describe("lastPlayed", () => {
    const git = { levels: 1, points: 0, pointsKind: "coins" as const, at: 100 };
    const sql = { levels: 1, points: 3, pointsKind: "stars" as const, at: 200 };

    it("picks the game with the newer save", () => {
        expect(lastPlayed({ git, sql })).toBe("sql");
        expect(lastPlayed({ git: { ...git, at: 300 }, sql })).toBe("git");
        expect(lastPlayed({ git, sql: null })).toBe("git");
        expect(lastPlayed({ git: null, sql })).toBe("sql");
        expect(lastPlayed({ git: null, sql: null })).toBeNull();
    });

    it("reads every app's save from a storage, and a storage that throws reads as nothing", () => {
        const store = new Map([["sql-mastery-progress", JSON.stringify({ version: 1, levels: { a: { stars: 3 } } })]]);
        const progress = readSavedProgress({ getItem: key => store.get(key) ?? null });
        expect(progress.git).toBeNull();
        expect(progress.sql).toEqual({ levels: 1, points: 3, pointsKind: "stars", at: 0 });
        expect(progress.rust).toBeNull();
        const denied = readSavedProgress({
            getItem: () => {
                throw new Error("denied");
            },
        });
        expect(Object.values(denied).every(value => value === null)).toBe(true);
    });
});
