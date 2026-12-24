-- The supporter board on devmastery.org: who asked to be named there, and under which name.
-- Nobody is on it without having entered themselves. Whether a row is shown is decided on every
-- read: Pro has to be active, or `supporter` set by a valid supporter code when the name was entered.
CREATE TABLE supporter_wall (
    user_id    INTEGER PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
    name       TEXT    NOT NULL,
    supporter  INTEGER NOT NULL DEFAULT 0 CHECK (supporter IN (0, 1)),
    -- Set by hand to take a name off the board; entering a new name does not undo it.
    hidden     INTEGER NOT NULL DEFAULT 0 CHECK (hidden IN (0, 1)),
    created_at INTEGER NOT NULL DEFAULT (unixepoch())
) STRICT;
