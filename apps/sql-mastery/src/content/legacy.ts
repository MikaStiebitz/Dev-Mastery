/**
 * The levels added when SQL Mastery grew from two courses to three (beginner, advanced, pro).
 *
 * Progress is keyed by level id, so nothing saved before is lost. But a stage or course that was
 * finished then has new levels now, and a learner who finished it must not lose what it unlocked:
 * the next course, the course exam and the badges. Those count a stage or course as done when every
 * level of it is done, or every level of it that is not on this list (`doneBefore`).
 *
 * Never shrink this list. The Worker holds the same one (`worker/src/catalogs/sql.ts`,
 * `SQL_ADDED_LEVELS`); the achievements parity test keeps the two equal.
 */
export const ADDED_LEVELS: readonly string[] = [
    "concat",
    "between",
    "not-like",
    "alter-table",
    "count-distinct",
    "group-multi",
    "case-sum",
    "exists",
    "correlated-subquery",
    "derived-table",
    "except",
    "delete-subquery",
    "window-over",
    "partition-by",
    "row-number",
    "rank",
    "running-total",
    "lag",
    "top-per-group",
    "cte",
    "cte-chain",
    "recursive-days",
    "recursive-tree",
    "recursive-path",
    "explain-plan",
    "create-index",
    "composite-index",
    "unique-index",
    "transaction",
    "rollback",
    "upsert",
    "returning",
    "check-constraint",
    "foreign-key",
    "view",
    "trigger",
];

const added = new Set(ADDED_LEVELS);

/** The level ids as they were before levels were added: what a learner had to finish then. */
export function levelsBefore(ids: readonly string[]): string[] {
    return ids.filter(id => !added.has(id));
}

/**
 * Every level is done, or every level that existed before the three-course release is. An empty set
 * (a stage made only of new levels) counts as done only when the current levels are.
 */
export function doneBefore(ids: readonly string[], isDone: (id: string) => boolean): boolean {
    if (ids.length > 0 && ids.every(isDone)) return true;
    const before = levelsBefore(ids);
    return before.length > 0 && before.every(isDone);
}
