// @vitest-environment node
import { describe, expect, it } from "vitest";

import { ALL_LEVELS, COURSES } from "~/content";
import {
    ACHIEVEMENT_IDS,
    getAchievements,
    maxStars,
    PERFECTIONIST_TARGET,
    STAR_COLLECTOR_TARGET,
    totalStars,
} from "~/lib/achievements";
import type { Progress, Stars } from "~/lib/progress";

import { SQL_ADDED_LEVELS, SQL_COURSES, SQL_LEVEL_IDS, SQL_STAGES } from "../../../../worker/src/catalogs/sql";
import { ADDED_LEVELS, levelsBefore } from "~/content/legacy";
import { SQL_ACHIEVEMENT_IDS, unlockedSqlAchievements } from "../../../../worker/src/sqlAchievements";

/**
 * The achievements are derived twice: here from the learner's own save, and in the account Worker
 * for the leaderboard. A badge that shows on your screen and not on the board (or the reverse) is a
 * bug nobody would believe, so both are run over the same saves.
 */

const ids = ALL_LEVELS.map(entry => entry.level.id);
const at = "2026-12-07T00:00:00.000Z";

function progressOf(stars: Record<string, number>): Progress {
    return {
        version: 1,
        levels: Object.fromEntries(Object.entries(stars).map(([id, s]) => [id, { stars: s as Stars, at }])),
    };
}

const unlockedIds = (progress: Progress) =>
    getAchievements(progress)
        .filter(a => a.unlocked)
        .map(a => a.id);

/** A small deterministic generator, so a failing save can be reproduced. */
function random(seed: number) {
    let state = seed;
    return () => {
        state = (state * 1664525 + 1013904223) % 2 ** 32;
        return state / 2 ** 32;
    };
}

describe("the Worker's SQL catalog and the game", () => {
    it("have the same courses, with the same stages", () => {
        expect(Object.keys(SQL_COURSES)).toEqual(COURSES.map(course => course.id));
        for (const course of COURSES) {
            expect(SQL_COURSES[course.id]).toEqual(course.stages.map(stage => stage.id));
        }
    });

    it("have the same levels in every stage, in the same order", () => {
        for (const stage of COURSES.flatMap(course => course.stages)) {
            expect(SQL_STAGES[stage.id], stage.id).toEqual(stage.levels.map(level => level.id));
        }
        expect(SQL_LEVEL_IDS).toEqual(ids);
    });

    it("name the same levels as added later, all of them levels the game has", () => {
        expect([...SQL_ADDED_LEVELS]).toEqual([...ADDED_LEVELS]);
        for (const id of ADDED_LEVELS) expect(ids, id).toContain(id);
    });
});

describe("a save from before the three courses", () => {
    // Every level of the two-course catalog, three stars each: a learner who had finished it all.
    const before = Object.fromEntries(levelsBefore(ids).map(id => [id, 3]));

    it("keeps every badge it had, and gets none of the pro course's", () => {
        const unlocked = unlockedIds(progressOf(before));
        for (const id of [
            "halfway",
            "completionist",
            "stage-clear",
            "filter-fan",
            "data-editor",
            "aggregator",
            "joiner",
            "subquery-sage",
            "beginner-course",
            "advanced-course",
            "flawless-course",
        ] as const) {
            expect(unlocked, id).toContain(id);
        }
        for (const id of ["window-watcher", "recursive-mind", "architect", "pro-course"] as const) {
            expect(unlocked, id).not.toContain(id);
        }
        expect(unlocked).toEqual(unlockedSqlAchievements(before));
    });

    it("still needs the new levels for a stage it had not finished", () => {
        const partly = { ...before };
        delete partly["between"];
        delete partly["where"];
        expect(unlockedIds(progressOf(partly))).not.toContain("filter-fan");
        expect(unlockedSqlAchievements(partly)).not.toContain("filter-fan");
    });
});

describe("achievements", () => {
    it("lists the Worker's ids in the Worker's order", () => {
        expect([...ACHIEVEMENT_IDS]).toEqual([...SQL_ACHIEVEMENT_IDS]);
        expect(getAchievements(progressOf({})).map(a => a.id)).toEqual([...ACHIEVEMENT_IDS]);
    });

    it("unlocks nothing on a fresh save and everything on a perfect one", () => {
        expect(unlockedIds(progressOf({}))).toEqual([]);
        expect(unlockedIds(progressOf(Object.fromEntries(ids.map(id => [id, 3]))))).toEqual([...ACHIEVEMENT_IDS]);
    });

    it("shows how close a locked one is", () => {
        const some = getAchievements(progressOf({ [ids[0]!]: 1, [ids[1]!]: 1, [ids[2]!]: 1 }));
        const going = some.find(a => a.id === "getting-going")!;
        expect([going.current, going.target, going.unlocked]).toEqual([3, 10, false]);
        const stars = some.find(a => a.id === "star-collector")!;
        expect([stars.current, stars.target]).toEqual([3, STAR_COLLECTOR_TARGET]);
    });

    it("can all be reached with the catalog there is", () => {
        expect(ids.length).toBeGreaterThanOrEqual(PERFECTIONIST_TARGET);
        expect(maxStars()).toBeGreaterThanOrEqual(STAR_COLLECTOR_TARGET);
        const perfect = progressOf(Object.fromEntries(ids.map(id => [id, 3])));
        expect(totalStars(perfect)).toBe(maxStars());
    });

    it("ignores a level this build does not define", () => {
        expect(unlockedIds(progressOf({ "retired-level": 3 }))).toEqual([]);
    });

    it("agrees with the Worker on 500 random saves", () => {
        const next = random(7);
        for (let round = 0; round < 500; round++) {
            // Bias towards whole chapters and courses, so the group badges fire as well as the counters.
            const fill = next();
            const stars: Record<string, number> = {};
            for (const id of ids) {
                if (next() < fill) stars[id] = next() < 0.5 ? 3 : 1 + Math.floor(next() * 3);
            }
            if (round % 5 === 0) for (const id of SQL_STAGES[Object.keys(SQL_STAGES)[round % 9]!]!) stars[id] = 3;
            if (round % 11 === 0) for (const id of SQL_COURSES.beginner!.flatMap(s => SQL_STAGES[s]!)) stars[id] = 3;

            expect(unlockedIds(progressOf(stars)), JSON.stringify(stars)).toEqual(unlockedSqlAchievements(stars));
        }
    });
});
