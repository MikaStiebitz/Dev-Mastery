/**
 * SQL Mastery's achievements, worked out on the server so the leaderboard can show other people's.
 *
 * `apps/sql-mastery/src/lib/achievements.ts` computes the same thing from a learner's own save.
 * The two must agree (a badge on your screen that is missing on the board is a bug nobody would
 * believe), so `apps/sql-mastery/src/test/achievementsParity.test.ts` runs both over the same saves
 * and fails if they differ. Change a rule in one place and that test names the other.
 *
 * Everything is derived from the levels an account has completed and their stars: nothing is
 * stored, so a badge costs no write and cannot disagree with the progress it describes. Pure, so
 * it is tested without a database.
 */

import { SQL_ADDED_LEVELS, SQL_COURSES, SQL_LEVEL_IDS, SQL_STAGES } from "./catalogs/sql";

const ADDED = new Set(SQL_ADDED_LEVELS);
/** A set of levels without the ones added later: what a learner had to finish before. */
const before = (ids: readonly string[]) => ids.filter(id => !ADDED.has(id));

export const SQL_ACHIEVEMENT_IDS = [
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

export type SqlAchievementId = (typeof SQL_ACHIEVEMENT_IDS)[number];

export const PERFECTIONIST_TARGET = 20;
export const STAR_COLLECTOR_TARGET = 60;
export const GETTING_GOING_TARGET = 10;

/** The levels "subquery-sage" asks for: every place the catalog nests a SELECT in a statement. */
export const SUBQUERY_LEVELS: readonly string[] = ["subquery-scalar", "subquery-in", "update-subquery"];

/** Stars per completed level id (1 to 3). A level absent from the map is not completed. */
export type SqlStars = Readonly<Record<string, number>>;

function clampStars(value: number | undefined): number {
    return typeof value === "number" && value >= 1 && value <= 3 ? Math.floor(value) : 1;
}

/** The ids of every achievement this progress has unlocked, in display order. */
export function unlockedSqlAchievements(completed: SqlStars): SqlAchievementId[] {
    // Only levels the catalog defines count, so a retired level cannot inflate a total.
    const done = new Map<string, number>();
    for (const id of SQL_LEVEL_IDS) {
        if (Object.hasOwn(completed, id)) done.set(id, clampStars(completed[id]));
    }

    const every = (ids: readonly string[]) => ids.length > 0 && ids.every(id => done.has(id));
    // Done, or done as it was before levels were added to it: a badge earned once stays earned.
    const all = (ids: readonly string[]) => every(ids) || every(before(ids));
    const stageDone = (stage: string) => all(SQL_STAGES[stage] ?? []);
    const courseLevels = (course: string) => (SQL_COURSES[course] ?? []).flatMap(stage => SQL_STAGES[stage] ?? []);

    let starTotal = 0;
    let threeStars = 0;
    for (const stars of done.values()) {
        starTotal += stars;
        if (stars === 3) threeStars += 1;
    }

    const unlocked: Record<SqlAchievementId, boolean> = {
        "first-query": done.size >= 1,
        "getting-going": done.size >= GETTING_GOING_TARGET,
        halfway:
            done.size >= Math.ceil(SQL_LEVEL_IDS.length / 2) ||
            before(SQL_LEVEL_IDS).filter(id => done.has(id)).length >= Math.ceil(before(SQL_LEVEL_IDS).length / 2),
        completionist: all(SQL_LEVEL_IDS),
        "stage-clear": Object.keys(SQL_STAGES).some(stageDone),
        "filter-fan": stageDone("filter"),
        "data-editor": stageDone("modify"),
        aggregator: stageDone("aggregate") && stageDone("group"),
        joiner: stageDone("join"),
        "subquery-sage": all(SUBQUERY_LEVELS),
        "window-watcher": stageDone("window"),
        "recursive-mind": stageDone("cte"),
        architect: stageDone("performance") && stageDone("design"),
        "beginner-course": all(courseLevels("beginner")),
        "advanced-course": all(courseLevels("sql-advanced")),
        "pro-course": all(courseLevels("sql-pro")),
        flawless: threeStars >= 1,
        perfectionist: threeStars >= PERFECTIONIST_TARGET,
        "star-collector": starTotal >= STAR_COLLECTOR_TARGET,
        "flawless-course":
            courseLevels("beginner").every(id => done.get(id) === 3) ||
            before(courseLevels("beginner")).every(id => done.get(id) === 3),
    };

    return SQL_ACHIEVEMENT_IDS.filter(id => unlocked[id]);
}
