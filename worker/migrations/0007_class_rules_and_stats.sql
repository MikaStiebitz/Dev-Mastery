-- Finer class settings and class statistics for the other Mastery apps (SQL Mastery first).
--
-- Only adds columns and one table, like 0006: nothing is rebuilt, because D1 enforces foreign keys
-- and a rebuilt `classes` or `app_progress` would cascade-delete their child rows. Git's classes and
-- Git's ledger are not touched; Git's client never sends or reads any of this.

-- A class's rules as JSON, validated and normalized by the Worker (`validateClassRules` in
-- `classroom.ts`): the hint policy and whether the query builder may be used, class-wide, plus
-- per-level overrides (a deadline, a hint policy) keyed by level id. '{}' means the defaults, which
-- is how the game plays outside a class, so every existing class keeps behaving as it did. Read by
-- the members' browsers, like the graph settings: a guide, not a lock. On the class row, so changing
-- it costs no extra writes.
ALTER TABLE classes ADD COLUMN rules TEXT NOT NULL DEFAULT '{}';

-- How the first completion of a level went, for the teacher's statistics: statements that failed
-- with an error, answers that ran but were wrong, whether the hints were opened, and the seconds
-- from first opening the level to solving it. NULL when the completing client did not say (every
-- completion synced before this migration, and older builds), which the statistics count as unknown
-- rather than as zero. Kept from the first completion that reported them: a replay for more stars
-- does not overwrite how hard the level was the first time.
ALTER TABLE app_progress ADD COLUMN mistakes INTEGER;
ALTER TABLE app_progress ADD COLUMN wrong INTEGER;
ALTER TABLE app_progress ADD COLUMN hinted INTEGER;
ALTER TABLE app_progress ADD COLUMN seconds INTEGER;

-- A level a student is working on and has not solved yet, so the teacher can see who is stuck
-- where. Written only for members of a class of the app, and only for that class's levels (the
-- INSERT checks both), at most every few seconds per student while they play. Counters only grow.
-- One row per student and level, WITHOUT ROWID like app_progress. Deleting the account, or resetting
-- the app's progress, removes the rows.
CREATE TABLE app_attempts (
    user_id    INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    app        TEXT    NOT NULL,
    level_id   TEXT    NOT NULL,
    mistakes   INTEGER NOT NULL DEFAULT 0,
    wrong      INTEGER NOT NULL DEFAULT 0,
    hinted     INTEGER NOT NULL DEFAULT 0,
    started_at INTEGER NOT NULL,              -- unix seconds the student first opened the level
    updated_at INTEGER NOT NULL,              -- unix seconds of the latest report
    PRIMARY KEY (user_id, app, level_id)
) STRICT, WITHOUT ROWID;
