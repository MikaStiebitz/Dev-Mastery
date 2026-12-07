import { ALL_LEVELS, COURSES, courseLevels, type Course } from "~/content";
import type { Progress } from "~/lib/progress";

/**
 * Achievements: milestones for SQL Mastery, derived from the levels a learner has completed and
 * their stars. Nothing is stored, so a badge costs no write, cannot disagree with the progress it
 * describes, and works with or without an account. The price: a badge has no "unlocked on" date.
 *
 * The Worker computes the same ids for the leaderboard (`worker/src/sqlAchievements.ts`). The two
 * must agree, so `test/achievementsParity.test.ts` runs both over the same saves.
 *
 * Each entry has `current` and `target` so a locked one can show how close it is; a bar saying
 * "7 / 10" gets finished, a bare "locked" gets ignored.
 */

export const ACHIEVEMENT_IDS = [
    "first-query",
    "getting-going",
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
    "flawless",
    "perfectionist",
    "star-collector",
    "flawless-course",
] as const;

export type AchievementId = (typeof ACHIEVEMENT_IDS)[number];

export interface Achievement {
    id: AchievementId;
    current: number;
    target: number;
    unlocked: boolean;
}

export const GETTING_GOING_TARGET = 10;
export const PERFECTIONIST_TARGET = 20;
export const STAR_COLLECTOR_TARGET = 60;

/** The levels "subquery-sage" asks for. Mirrors the Worker; the parity test holds the two together. */
export const SUBQUERY_LEVELS: readonly string[] = ["subquery-scalar", "subquery-in", "update-subquery"];

const STAGES = COURSES.flatMap(course => course.stages);

/** The level ids of the stages with these ids, in order. */
function stageLevelIds(...stageIds: string[]): string[] {
    return STAGES.filter(stage => stageIds.includes(stage.id)).flatMap(stage => stage.levels.map(level => level.id));
}

function courseIds(courseId: string): string[] {
    const course: Course | undefined = COURSES.find(item => item.id === courseId);
    return course ? courseLevels(course).map(entry => entry.level.id) : [];
}

function entry(id: AchievementId, current: number, target: number): Achievement {
    const capped = Math.max(0, Math.min(current, target));
    return { id, current: capped, target, unlocked: target > 0 && capped >= target };
}

export function getAchievements(progress: Progress): Achievement[] {
    // Only levels this build defines count, so a level removed in a later release cannot inflate a total.
    const stars = new Map<string, number>();
    for (const { level } of ALL_LEVELS) {
        const record = progress.levels[level.id];
        if (record) stars.set(level.id, record.stars);
    }
    const doneIn = (ids: readonly string[]) => ids.filter(id => stars.has(id)).length;
    const threeIn = (ids: readonly string[]) => ids.filter(id => stars.get(id) === 3).length;

    const total = ALL_LEVELS.length;
    const done = stars.size;
    let starTotal = 0;
    let threeStars = 0;
    for (const value of stars.values()) {
        starTotal += value;
        if (value === 3) threeStars += 1;
    }

    const stagesDone = STAGES.filter(stage => stage.levels.every(level => stars.has(level.id)));

    const filter = stageLevelIds("filter");
    const modify = stageLevelIds("modify");
    const aggregate = stageLevelIds("aggregate", "group");
    const join = stageLevelIds("join");
    const beginner = courseIds("beginner");
    const advanced = courseIds("sql-advanced");

    return [
        entry("first-query", done, 1),
        entry("getting-going", done, GETTING_GOING_TARGET),
        entry("halfway", done, Math.ceil(total / 2)),
        entry("completionist", done, total),
        entry("stage-clear", stagesDone.length > 0 ? 1 : 0, 1),
        entry("filter-fan", doneIn(filter), filter.length),
        entry("data-editor", doneIn(modify), modify.length),
        entry("aggregator", doneIn(aggregate), aggregate.length),
        entry("joiner", doneIn(join), join.length),
        entry("subquery-sage", doneIn(SUBQUERY_LEVELS), SUBQUERY_LEVELS.length),
        entry("beginner-course", doneIn(beginner), beginner.length),
        entry("advanced-course", doneIn(advanced), advanced.length),
        entry("flawless", threeStars, 1),
        entry("perfectionist", threeStars, PERFECTIONIST_TARGET),
        entry("star-collector", starTotal, STAR_COLLECTOR_TARGET),
        entry("flawless-course", threeIn(beginner), beginner.length),
    ];
}

/** Stars the learner could earn in the whole catalog: three per level. */
export function maxStars(): number {
    return ALL_LEVELS.length * 3;
}

export function totalStars(progress: Progress): number {
    return ALL_LEVELS.reduce((sum, { level }) => sum + (progress.levels[level.id]?.stars ?? 0), 0);
}
