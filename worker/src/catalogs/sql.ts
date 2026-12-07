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
    "sql-advanced": ["aggregate", "group", "join", "logic", "bulk-modify"],
};

/**
 * The stages in teaching order, each with its levels: the grouping the achievements are written
 * against (`sqlAchievements.ts`). Stage ids are the game's own (`apps/sql-mastery/src/content`).
 */
export const SQL_STAGES: Readonly<Record<string, readonly string[]>> = {
    // Beginner course (beginner)
    select: ["select-all", "pick-columns", "calculate", "distinct"],
    filter: ["where", "compare", "and-or", "in", "like", "null"],
    sort: ["order-by", "multi-sort", "limit", "offset"],
    modify: ["insert", "update", "delete", "create-table"],
    // Advanced course (sql-advanced)
    aggregate: ["count-rows", "count-null", "sum-avg", "min-max"],
    group: ["group-by", "group-sum", "having", "group-month"],
    join: ["inner-join", "join-three", "left-join", "left-join-count", "join-revenue", "self-join"],
    logic: ["case", "coalesce", "string-functions", "date-functions", "subquery-scalar", "subquery-in", "union"],
    "bulk-modify": ["insert-select", "update-subquery"],
};

/** Every level id, in teaching order (the order a class shows them in). */
export const SQL_LEVEL_IDS: readonly string[] = Object.values(SQL_COURSES).flatMap(stages =>
    stages.flatMap(stage => SQL_STAGES[stage] ?? []),
);
