import { describe, expect, it } from "vitest";

import { findExtrasApp, mergeExtras as workerMerge, validateExtras } from "../../../worker/src/extras";
import { emptyExtras, mergeExtras, sanitizeExtras, type ExtrasApp } from "../src/extras";

/**
 * The Worker decides what an account stores and the client merges what it gets back, so the two
 * `mergeExtras` must agree on every input, and the apps' registries (which ids exist) must too. The
 * Worker is deployed on its own and bundles nothing from the apps, hence the copy and this test.
 */

const APPS: Record<string, ExtrasApp> = {
    git: { id: "git", courses: ["beginner", "advanced", "pro"], shopItems: [], arcadeGames: [] },
    sql: {
        id: "sql",
        courses: ["beginner", "sql-advanced", "sql-pro"],
        shopItems: ["zebra", "phosphor", "wide", "dusk", "copper", "graphite", "legend", "relation", "blueprint", "ledger"],
        arcadeGames: ["clause-order", "bug-hunt", "result-guess", "join-detective"],
    },
    frontend: { id: "frontend", courses: ["css-basics", "html-a11y", "css-layout", "css-modern", "tailwind"], shopItems: [], arcadeGames: [] },
    python: { id: "python", courses: ["beginner", "advanced", "pro"], shopItems: [], arcadeGames: [] },
    api: { id: "api", courses: ["beginner", "advanced", "pro"], shopItems: [], arcadeGames: [] },
    rust: { id: "rust", courses: ["beginner", "advanced", "pro"], shopItems: [], arcadeGames: [] },
    math: {
        id: "math",
        courses: ["numbers", "fractions", "geometry-basics", "algebra", "functions", "geometry", "stochastics", "calculus", "linear-algebra", "higher-math"],
        shopItems: [],
        arcadeGames: [],
    },
};

/** A small deterministic generator, so the cases are the same on every run. */
function rng(seed: number) {
    let state = seed;
    return () => {
        state = (state * 1664525 + 1013904223) >>> 0;
        return state / 0x100000000;
    };
}

function randomDoc(next: () => number, app: ExtrasApp): unknown {
    const pick = <T>(items: readonly T[]) => items.filter(() => next() < 0.5);
    const dates = ["2026-11-30", "2026-12-01T10:00:00.000Z", "2026-12-02T08:30:00.000Z"];
    const exams: Record<string, unknown> = {};
    for (const course of app.courses) {
        if (next() < 0.6) {
            exams[course] = {
                passed: next() < 0.5,
                ...(next() < 0.5 ? { passedAt: dates[Math.floor(next() * dates.length)] } : {}),
                bestSolved: Math.floor(next() * 5),
                total: 4,
                attempts: Math.floor(next() * 4),
                ...(next() < 0.5 ? { bestPassDurationMs: Math.floor(next() * 600_000) } : {}),
                lastTaskIds: pick(["a", "b", "c", "d"]),
                ...(next() < 0.5 ? { lastSolved: Math.floor(next() * 5), lastPassed: next() < 0.5 } : {}),
            };
        }
    }
    const issued: Record<string, string> = {};
    for (const course of app.courses) if (next() < 0.4) issued[course] = dates[Math.floor(next() * dates.length)]!;
    const arcade: Record<string, unknown> = {};
    for (const game of app.arcadeGames) {
        if (next() < 0.6)
            arcade[game] = { best: Math.floor(next() * 100), plays: Math.floor(next() * 5), paid: next() < 0.5 };
    }
    return {
        exams,
        certificates: { kept: pick(app.courses), issued },
        shop: { owned: pick(app.shopItems) },
        arcade,
    };
}

describe("the client's mergeExtras and the Worker's", () => {
    for (const [id, app] of Object.entries(APPS)) {
        it(`agree on ${id} for 300 random pairs`, () => {
            const worker = findExtrasApp(id)!;
            const next = rng(id === "git" ? 7 : 11);
            for (let i = 0; i < 300; i++) {
                const rawA = randomDoc(next, app);
                const rawB = randomDoc(next, app);
                const a = validateExtras(rawA, worker)!;
                const b = validateExtras(rawB, worker)!;
                expect(a, JSON.stringify(rawA)).not.toBeNull();
                const fromWorker = workerMerge(a, b, worker);
                const fromClient = mergeExtras(sanitizeExtras(rawA, app), sanitizeExtras(rawB, app), app);
                expect(JSON.stringify(fromClient)).toBe(JSON.stringify(fromWorker));
            }
        });

        it(`reads a Worker document back unchanged for ${id}`, () => {
            const worker = findExtrasApp(id)!;
            const doc = validateExtras(randomDoc(rng(3), app), worker)!;
            expect(sanitizeExtras(JSON.parse(JSON.stringify(doc)), app)).toEqual(doc);
            expect(mergeExtras(emptyExtras(), emptyExtras(), app)).toEqual(emptyExtras());
        });

        it(`names the same courses, items and games as the Worker for ${id}`, () => {
            const worker = findExtrasApp(id)!;
            expect([...worker.courses].sort()).toEqual([...app.courses].sort());
            expect([...worker.shopItems].sort()).toEqual([...app.shopItems].sort());
            expect([...worker.arcadeGames].sort()).toEqual([...app.arcadeGames].sort());
        });
    }
});
