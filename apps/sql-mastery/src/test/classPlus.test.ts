import { DEFAULT_RULES, type ClassRules, type TeacherClassDetail } from "@mastery/account";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { ALL_LEVELS } from "~/content";
import { finishAttempt, parseAttempts, readAttempt, recordAttempt } from "~/lib/attempts";
import {
    fromLocalInput,
    insertLevels,
    moveLevel,
    moveLevelBy,
    planDiff,
    removeLevels,
    rulesForPlan,
    sameRules,
    sortByCourse,
    toLocalInput,
    withLevelRule,
} from "~/lib/classPlan";
import { hintsOpen, levelPolicy } from "~/lib/classPolicy";
import { classOverview, levelStats, openAttempt, openAttempts, STUCK_MINUTES, STUCK_TRIES } from "~/lib/classStats";
import { EMPTY_PROGRESS, withCompletion, type Progress } from "~/lib/progress";

const [A, B, C, D] = ALL_LEVELS.map(entry => entry.level.id) as [string, string, string, string];
const T0 = Date.parse("2026-03-02T09:00:00.000Z");
const iso = (ms: number) => new Date(ms).toISOString();

describe("the class plan", () => {
    it("inserts without duplicates, where it was dropped, up to the limit", () => {
        expect(insertLevels([A, B], [C, A], 1)).toEqual({ plan: [A, C, B], added: [C], overflow: 0 });
        const full = insertLevels([A], [B, C], undefined, 2);
        expect(full.plan).toEqual([A, B]);
        expect(full.overflow).toBe(1);
        const same = [A];
        expect(insertLevels(same, [A]).plan).toBe(same);
    });

    it("moves, removes and sorts back into course order", () => {
        expect(moveLevel([A, B, C], 0, 2)).toEqual([B, C, A]);
        expect(moveLevelBy([A, B, C], C, -1)).toEqual([A, C, B]);
        const plan = [A, B];
        expect(moveLevelBy(plan, A, -1)).toBe(plan);
        expect(removeLevels([A, B, C], [B])).toEqual([A, C]);
        expect(sortByCourse([D, B, A])).toEqual([A, B, D]);
    });

    it("says what a save changes", () => {
        expect(planDiff([A, B, C], [C, A, D])).toEqual({ added: 1, removed: 1, reordered: true });
        expect(planDiff([A, B], [A, B])).toEqual({ added: 0, removed: 0, reordered: false });
    });

    it("keeps per-level rules only while they override something, and only for planned levels", () => {
        let rules: ClassRules = DEFAULT_RULES;
        rules = withLevelRule(rules, A, { hints: "off" });
        rules = withLevelRule(rules, B, { dueAt: iso(T0) });
        expect(rules.levels).toEqual({ [A]: { dueAt: null, hints: "off" }, [B]: { dueAt: iso(T0), hints: null } });
        expect(withLevelRule(rules, A, { hints: null }).levels[A]).toBeUndefined();
        expect(rulesForPlan(rules, [B]).levels).toEqual({ [B]: { dueAt: iso(T0), hints: null } });
        expect(
            sameRules(rules, {
                ...rules,
                levels: { ...rules.levels, [B]: { dueAt: "2026-03-02T09:00:00Z", hints: null } },
            }),
        ).toBe(true);
        expect(sameRules(rules, DEFAULT_RULES)).toBe(false);
    });

    it("round-trips a deadline through the date field in local time", () => {
        expect(toLocalInput(null)).toBe("");
        expect(fromLocalInput("")).toBeNull();
        const local = toLocalInput(iso(T0));
        expect(local).toMatch(/^\d{4}-\d\d-\d\dT\d\d:\d\d$/);
        expect(fromLocalInput(local)).toBe(iso(T0));
    });
});

const member = (username: string, extra: Partial<TeacherClassDetail["members"][number]> = {}) => ({
    username,
    joinedAt: iso(T0),
    lastActiveAt: null,
    current: null,
    completed: {},
    ...extra,
});

function detailWith(
    members: TeacherClassDetail["members"],
    overrides: Partial<TeacherClassDetail> = {},
): TeacherClassDetail {
    return {
        id: 1,
        app: "sql",
        name: "9a",
        code: "ABCDEFGH",
        note: "",
        levels: [A, B],
        joinOpen: true,
        dueAt: null,
        createdAt: iso(T0),
        updatedAt: iso(T0),
        members,
        ...overrides,
    };
}

describe("class statistics", () => {
    const now = T0 + 60 * 60_000;

    it("calls an active attempt stuck after enough tries or minutes, and an old one neither", () => {
        const fresh = { mistakes: 1, wrong: 0, hinted: false, startedAt: iso(now - 60_000), updatedAt: iso(now) };
        expect(openAttempt("a", A, fresh, now)).toMatchObject({ tries: 1, active: true, stuck: false });
        expect(openAttempt("a", A, { ...fresh, wrong: STUCK_TRIES - 1 }, now).stuck).toBe(true);
        expect(openAttempt("a", A, { ...fresh, startedAt: iso(now - STUCK_MINUTES * 60_000) }, now).stuck).toBe(true);
        expect(openAttempt("a", A, { ...fresh, mistakes: 9, updatedAt: iso(now - 31 * 60_000) }, now)).toMatchObject({
            active: false,
            stuck: false,
        });
    });

    it("averages only what is known, and counts open attempts and late learners", () => {
        const detail = detailWith(
            [
                member("anna", {
                    completed: { [A]: { at: iso(T0), stars: 1, mistakes: 3, wrong: 1, hinted: true, seconds: 300 } },
                }),
                // Synced by an older build: done, but no statistics.
                member("ben", { completed: { [A]: { at: iso(T0), stars: 3 } } }),
                member("cem", {
                    attempts: {
                        [A]: {
                            mistakes: 2,
                            wrong: 2,
                            hinted: false,
                            startedAt: iso(now - 120_000),
                            updatedAt: iso(now),
                        },
                    },
                }),
            ],
            { dueAt: iso(T0) },
        );
        const stats = levelStats(detail, A, now);
        expect(stats).toMatchObject({
            done: 2,
            avgStars: 2,
            avgTries: 4,
            medianSeconds: 300,
            opened: 1,
            working: 1,
            stuck: 1,
            totalTries: 8,
            overdue: 1,
        });
        expect(stats.hintedShare).toBe(0.5);
        expect(levelStats(detail, B, now)).toMatchObject({ done: 0, avgStars: null, avgTries: null, overdue: 3 });

        const overview = classOverview(detail, now);
        expect(overview).toMatchObject({ members: 3, finished: 0, stuckNow: 1, workingNow: 1 });
        expect(overview.progress).toBeCloseTo(2 / 6);
        expect(overview.hardest.map(item => item.levelId)).toEqual([A]);
        expect(openAttempts(detail, now).map(item => item.username)).toEqual(["cem"]);
    });

    it("uses a level's own deadline over the class's", () => {
        const detail = detailWith([member("anna")], {
            dueAt: iso(now + 86_400_000),
            rules: { hints: "on", builder: true, levels: { [B]: { dueAt: iso(T0), hints: null } } },
        });
        expect(levelStats(detail, A, now).overdue).toBe(0);
        expect(levelStats(detail, B, now).overdue).toBe(1);
    });
});

describe("a class's rules on a level", () => {
    const cached = {
        id: 3,
        name: "9a",
        teacher: "Frau L",
        levels: [C, A, B],
        sequential: true,
        dueAt: iso(T0),
        rules: { hints: "after", builder: false, levels: { [A]: { dueAt: null, hints: "off" } } } as ClassRules,
    };

    it("applies the class's rules and points to the earlier level in a class played in order", () => {
        const progress: Progress = EMPTY_PROGRESS;
        expect(levelPolicy(cached, D, progress)).toBeNull();
        expect(levelPolicy(cached, A, progress)).toMatchObject({
            hints: "off",
            builder: false,
            dueAt: iso(T0),
            blockedBy: C,
        });
        expect(levelPolicy(cached, C, progress)?.blockedBy).toBeNull();
        const done = withCompletion(progress, C, 3, new Date(T0));
        expect(levelPolicy(cached, B, done)?.blockedBy).toBe(A);
        expect(levelPolicy({ ...cached, sequential: false }, B, progress)?.blockedBy).toBeNull();
        // A cache written by an older build has no rules: the game's defaults.
        expect(levelPolicy({ id: 3, name: "9a", teacher: "x", levels: [A] }, A, progress)).toMatchObject({
            hints: "on",
            builder: true,
            dueAt: null,
            blockedBy: null,
        });
    });

    it("opens hints by policy", () => {
        expect(hintsOpen(null, 0)).toBe(true);
        expect(hintsOpen({ hints: "off" }, 99)).toBe(false);
        expect(hintsOpen({ hints: "after" }, 1)).toBe(false);
        expect(hintsOpen({ hints: "after" }, 2)).toBe(true);
    });
});

describe("attempts on this device", () => {
    beforeEach(() => localStorage.clear());
    afterEach(() => {
        localStorage.clear();
        vi.useRealTimers();
    });

    it("counts tries across visits and turns into the completion's statistics", () => {
        const start = new Date(T0);
        recordAttempt(A, "open", start);
        recordAttempt(A, "mistake", start);
        recordAttempt(A, "open", new Date(T0 + 1000));
        recordAttempt(A, "wrong", start);
        recordAttempt(A, "hint", start);
        expect(readAttempt(A)).toEqual({ startedAt: iso(T0), mistakes: 1, wrong: 1, hinted: true });
        expect(finishAttempt(A, new Date(T0 + 95_000))).toEqual({ mistakes: 1, wrong: 1, hinted: true, seconds: 95 });
        expect(readAttempt(A)).toBeUndefined();
        expect(finishAttempt(A)).toEqual({});
    });

    it("drops malformed stored attempts", () => {
        expect(parseAttempts('{"a":{"startedAt":"x","mistakes":1,"wrong":0,"hinted":false},"b":5}')).toEqual({});
        expect(parseAttempts("not json")).toEqual({});
    });

    it("keeps the first completion's statistics in the progress", () => {
        const first = withCompletion(EMPTY_PROGRESS, A, 1, new Date(T0), { mistakes: 4, seconds: 60 });
        expect(first.levels[A]).toEqual({ stars: 1, at: iso(T0), mistakes: 4, seconds: 60 });
        const replay = withCompletion(first, A, 3, new Date(T0 + 1000), { mistakes: 0, seconds: 5 });
        expect(replay.levels[A]).toEqual({ stars: 3, at: iso(T0), mistakes: 4, seconds: 60 });
    });
});
