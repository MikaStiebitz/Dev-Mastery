import { describe, expect, it, vi } from "vitest";

import {
    classRules,
    createClassroomClient,
    DEFAULT_RULES,
    levelDue,
    levelHints,
    type ClassRules,
} from "../src/classes";
import { createAccountClient } from "../src/client";
import { levelsToUpload, mergeRecord, pickStats, sanitizeLevels } from "../src/levels";

const T1 = "2026-03-02T09:00:00.000Z";
const T2 = "2026-03-03T09:00:00.000Z";

describe("class rules", () => {
    const rules: ClassRules = {
        hints: "after",
        builder: false,
        levels: { "select-all": { dueAt: T2, hints: "off" }, "pick-columns": { dueAt: null, hints: null } },
    };

    it("reads the defaults from a Worker that sends none", () => {
        expect(classRules({})).toBe(DEFAULT_RULES);
        expect(classRules(null)).toBe(DEFAULT_RULES);
        expect(classRules({ rules })).toBe(rules);
    });

    it("lets a level override the class's hints and deadline", () => {
        expect(levelHints(rules, "select-all")).toBe("off");
        expect(levelHints(rules, "pick-columns")).toBe("after");
        expect(levelHints(rules, "where-basics")).toBe("after");
        expect(levelDue(rules, T1, "select-all")).toBe(T2);
        expect(levelDue(rules, T1, "pick-columns")).toBe(T1);
        expect(levelDue(DEFAULT_RULES, null, "select-all")).toBeNull();
    });

    it("reports an attempt to the app's attempt route", async () => {
        const fetch = vi.fn(async () => new Response(null, { status: 204 }));
        const api = createClassroomClient(createAccountClient({ baseUrl: "https://api.test", app: "sql", fetch }));
        const report = { level: "select-all", mistakes: 2, wrong: 1, hinted: false, startedAt: T1 };
        const result = await api.reportAttempt("tok", report);
        expect(result.ok).toBe(true);
        const [url, init] = fetch.mock.calls[0] as unknown as [string, RequestInit];
        expect(url).toBe("https://api.test/v1/apps/sql/attempt");
        expect(init.method).toBe("POST");
        expect(JSON.parse(String(init.body))).toEqual(report);
    });
});

describe("level statistics", () => {
    it("keeps only well-formed statistics", () => {
        expect(pickStats({ mistakes: 2.7, wrong: -1, seconds: Number.NaN, hinted: "yes" })).toEqual({ mistakes: 2 });
        expect(sanitizeLevels({ "select-all": { stars: 2, at: T1, mistakes: 3, hinted: true } })).toEqual({
            "select-all": { stars: 2, at: T1, mistakes: 3, hinted: true },
        });
    });

    it("keeps the statistics of the first completion through a merge", () => {
        const first = { stars: 1 as const, at: T1, mistakes: 5, hinted: true };
        const replay = { stars: 3 as const, at: T2, mistakes: 0, hinted: false };
        expect(mergeRecord(replay, first)).toEqual({ stars: 3, at: T1, mistakes: 5, hinted: true });
        expect(mergeRecord(first, replay)).toEqual({ stars: 3, at: T1, mistakes: 5, hinted: true });
        // The first has none (an older build): the other side's are better than nothing.
        expect(mergeRecord({ stars: 1, at: T1 }, replay)).toEqual({ stars: 3, at: T1, mistakes: 0, hinted: false });
    });

    it("uploads the statistics with a level the server lacks", () => {
        expect(levelsToUpload({ "select-all": { stars: 2, at: T1, mistakes: 1, seconds: 40 } }, {})).toEqual([
            { id: "select-all", stars: 2, at: T1, mistakes: 1, seconds: 40 },
        ]);
    });
});
