/**
 * The SQL Mastery levels this Worker stores progress for.
 *
 * A copy of the ids in `apps/sql-mastery/src/content`, not an import: the Worker is deployed on its
 * own and bundles nothing from the apps. A parity test in the app
 * (`apps/sql-mastery/src/test/worker-catalog.test.ts`) fails the moment the two disagree, so a new
 * level is added here in the same change that adds it to the game.
 *
 * A level the game has and this list lacks is answered in `rejected` and not stored. The client
 * keeps it locally and sends it again, so deploying the Worker after the site loses nothing.
 */
export const SQL_COURSES: Readonly<Record<string, readonly string[]>> = {
    beginner: ["select", "filter", "sort", "modify"],
    "sql-advanced": ["aggregate", "group", "join", "logic", "subqueries", "bulk-modify"],
    "sql-pro": ["window", "cte", "performance", "transactions", "design"],
};

/**
 * The stages in teaching order, each with its levels: the grouping the achievements are written
 * against (`sqlAchievements.ts`). Stage ids are the game's own (`apps/sql-mastery/src/content`).
 */
export const SQL_STAGES: Readonly<Record<string, readonly string[]>> = {
    // Beginner course (beginner)
    select: ["select-all", "pick-columns", "calculate", "concat", "distinct"],
    filter: ["where", "compare", "between", "and-or", "in", "like", "not-like", "null"],
    sort: ["order-by", "multi-sort", "limit", "offset"],
    modify: ["insert", "update", "delete", "create-table", "alter-table", "drop-table"],
    // Advanced course (sql-advanced)
    aggregate: ["count-rows", "count-null", "sum-avg", "min-max", "count-distinct"],
    group: ["group-by", "group-sum", "having", "group-month", "group-multi"],
    join: [
        "inner-join",
        "join-three",
        "left-join",
        "left-join-count",
        "join-revenue",
        "self-join",
        "right-join",
        "full-join",
        "cross-join",
    ],
    logic: ["case", "coalesce", "string-functions", "date-functions", "case-sum", "integer-division", "cast"],
    subqueries: ["subquery-scalar", "subquery-in", "exists", "correlated-subquery", "derived-table", "union", "except"],
    "bulk-modify": ["insert-select", "update-subquery", "delete-subquery"],
    // Pro course (sql-pro)
    window: [
        "window-over",
        "partition-by",
        "row-number",
        "rank",
        "running-total",
        "moving-average",
        "last-value",
        "lag",
        "top-per-group",
    ],
    cte: ["cte", "cte-chain", "recursive-days", "recursive-tree", "recursive-path"],
    performance: ["explain-plan", "create-index", "composite-index", "unique-index", "drop-index"],
    transactions: ["transaction", "rollback", "savepoint", "upsert", "returning"],
    design: ["check-constraint", "foreign-key", "normalise-split", "normalise-link", "view", "drop-view", "trigger"],
};

/** Every level id, in teaching order (the order a class shows them in). */
export const SQL_LEVEL_IDS: readonly string[] = Object.values(SQL_COURSES).flatMap(stages =>
    stages.flatMap(stage => SQL_STAGES[stage] ?? []),
);

/**
 * The levels added when SQL Mastery grew from two courses to three. A learner who finished a stage
 * or course before that keeps what it unlocked: its badges, the next course and the exam count
 * the stage or course as done once every level of it from before is done. Never shrink this list;
 * the app holds the same list and the rules (`apps/sql-mastery/src/content/legacy.ts`).
 */
export const SQL_ADDED_LEVELS: readonly string[] = [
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

/**
 * The second wave of new levels. A stage or course counts as done for whoever had done every level
 * of it that existed before this wave, before `since`. The app holds the same wave.
 */
export const SQL_SECOND_WAVE: { readonly since: string; readonly levels: readonly string[] } = {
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
