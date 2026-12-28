import { ALL_LEVELS, COURSES, courseLevels, type Course } from "~/content";
import { doneBefore, levelsBefore, SECOND_WAVE } from "~/content/legacy";
import { doneAt, type Progress } from "~/lib/progress";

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
    "window-watcher",
    "recursive-mind",
    "architect",
    "beginner-course",
    "advanced-course",
    "pro-course",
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
    const has = (id: string) => stars.has(id);
    const isThree = (id: string) => stars.get(id) === 3;
    // A set done as it was before levels were added to it counts in full: a badge earned stays earned.
    const at = (id: string) => doneAt(progress, id);
    const finished = (ids: readonly string[]) => doneBefore(ids, has, at);
    const doneIn = (ids: readonly string[]) => (finished(ids) ? ids.length : ids.filter(has).length);
    const threeIn = (ids: readonly string[]) =>
        doneBefore(ids, isThree, at) ? ids.length : ids.filter(isThree).length;

    const total = ALL_LEVELS.length;
    const done = stars.size;
    let starTotal = 0;
    let threeStars = 0;
    for (const value of stars.values()) {
        starTotal += value;
        if (value === 3) threeStars += 1;
    }

    const stagesDone = STAGES.filter(stage => finished(stage.levels.map(level => level.id)));
    const allIds = ALL_LEVELS.map(({ level }) => level.id);
    // Half of the levels there were before a wave of new ones, reached before it (content/legacy.ts).
    const halfDone = (ids: readonly string[]) =>
        ids.filter(id => has(id) && at(id) < Date.parse(SECOND_WAVE.since)).length >= Math.ceil(ids.length / 2);
    const halfwayKept =
        halfDone(levelsBefore(allIds)) || halfDone(allIds.filter(id => !SECOND_WAVE.levels.includes(id)));

    // A badge for two stages: each may have been finished under its own rule, as the Worker counts it.
    const doneInStages = (...stageIds: string[]) => {
        const levels = stageLevelIds(...stageIds);
        return stageIds.every(id => finished(stageLevelIds(id))) ? levels.length : levels.filter(has).length;
    };

    const filter = stageLevelIds("filter");
    const modify = stageLevelIds("modify");
    const aggregate = stageLevelIds("aggregate", "group");
    const join = stageLevelIds("join");
    const windows = stageLevelIds("window");
    const recursion = stageLevelIds("cte");
    const design = stageLevelIds("performance", "design");
    const beginner = courseIds("beginner");
    const advanced = courseIds("sql-advanced");
    const pro = courseIds("sql-pro");

    return [
        entry("first-query", done, 1),
        entry("getting-going", done, GETTING_GOING_TARGET),
        entry("halfway", halfwayKept ? total : done, Math.ceil(total / 2)),
        entry("completionist", doneIn(allIds), total),
        entry("stage-clear", stagesDone.length > 0 ? 1 : 0, 1),
        entry("filter-fan", doneIn(filter), filter.length),
        entry("data-editor", doneIn(modify), modify.length),
        entry("aggregator", doneInStages("aggregate", "group"), aggregate.length),
        entry("joiner", doneIn(join), join.length),
        entry("subquery-sage", doneIn(SUBQUERY_LEVELS), SUBQUERY_LEVELS.length),
        entry("window-watcher", doneIn(windows), windows.length),
        entry("recursive-mind", doneIn(recursion), recursion.length),
        entry("architect", doneInStages("performance", "design"), design.length),
        entry("beginner-course", doneIn(beginner), beginner.length),
        entry("advanced-course", doneIn(advanced), advanced.length),
        entry("pro-course", doneIn(pro), pro.length),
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
