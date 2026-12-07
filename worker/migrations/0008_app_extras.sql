-- What an app keeps besides level progress, so a second browser shows it too: final-exam results,
-- earned certificates, the SQL shop's bought items and the SQL arcade's scores (`src/extras.ts`).
--
-- One row per account and app, holding one small JSON document that the Worker validates and
-- merges (every part only grows), so the row is written only when a sync adds something. Like the
-- stars these are cosmetic claims: nothing here is priced, ranked or read by a leaderboard, which
-- is why a document is enough and Git's ledger is not touched.
--
-- Only adds a table. Nothing is rebuilt: D1 enforces foreign keys and cannot be told not to, so
-- dropping and recreating `users` would cascade-delete their child rows. Deleting an account
-- cascades here, for every app at once.
CREATE TABLE app_extras (
    user_id    INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    app        TEXT    NOT NULL,                  -- 'git' or 'sql', from the registry in extras.ts
    data       TEXT    NOT NULL,                  -- the merged JSON document
    updated_at INTEGER NOT NULL DEFAULT (unixepoch()),
    PRIMARY KEY (user_id, app)
) STRICT, WITHOUT ROWID;
