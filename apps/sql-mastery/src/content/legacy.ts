/**
 * Levels added after a course's release, and the rules that keep them from taking anything away.
 *
 * Progress is keyed by level id, so nothing saved before is lost. But a stage or course that was
 * finished then has new levels now, and a learner who finished it must not lose what it unlocked:
 * the next course, the course exam, the certificate and the badges. Those go by `doneBefore`.
 *
 * There have been two waves of new levels:
 * 1. `ADDED_LEVELS`, when two courses became three (beginner, advanced, pro). A stage or course
 *    counts as done once every level of it from before is done, whenever that was.
 * 2. `SECOND_WAVE`: a stage or course counts as done for whoever had done every level of it that
 *    existed before this wave, before the wave's `since` day.
 * The first rule does not waive the second wave for someone who finishes only after its day: they
 * do the newer levels too.
 *
 * Never shrink either list. The Worker holds the same ones (`worker/src/catalogs/sql.ts`,
 * `SQL_ADDED_LEVELS` and `SQL_SECOND_WAVE`); the achievements parity test keeps them equal.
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

export const SECOND_WAVE: { readonly since: string; readonly levels: readonly string[] } = {
    since: "2027-01-04",
    levels: [
        "drop-table",
        "right-join",
        "full-join",
        "cross-join",
        "integer-division",
        "cast",
        "moving-average",
        "last-value",
        "drop-index",
        "savepoint",
        "normalise-split",
        "normalise-link",
        "drop-view",
    ],
};

const first = new Set(ADDED_LEVELS);
const second = new Set(SECOND_WAVE.levels);
const secondDay = Date.parse(SECOND_WAVE.since);

/** The level ids as they were before any level was added: two courses. */
export function levelsBefore(ids: readonly string[]): string[] {
    return ids.filter(id => !first.has(id) && !second.has(id));
}

/**
 * Whether a set of levels (a stage, a course) counts as done: every level is, or one of the two
 * rules above applies. A set made only of new levels counts as done only when they all are.
 *
 * `doneAt` is when a done level was first done, in ms; 0 when that is not known.
 */
export function doneBefore(
    ids: readonly string[],
    isDone: (id: string) => boolean,
    doneAt: (id: string) => number,
): boolean {
    if (ids.length > 0 && ids.every(isDone)) return true;
    const inTime = (id: string) => isDone(id) && doneAt(id) < secondDay;

    const beforeSecond = ids.filter(id => !second.has(id));
    if (beforeSecond.length > 0 && beforeSecond.every(inTime)) return true;

    const original = levelsBefore(ids);
    if (original.length === 0 || !original.every(isDone)) return false;
    return original.every(inTime) || ids.filter(id => second.has(id)).every(isDone);
}
