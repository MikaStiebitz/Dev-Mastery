-- Public profiles on devmastery.org, and the links shown beside a name on the supporter board.
-- A row is made only by its owner saving the profile form. The page is shown only while `published`
-- is set and Pro is active; the links also show on the owner's Hall of Fame entry, which a
-- supporter without Pro may have too. Deleting the account deletes the row.
CREATE TABLE profiles (
    user_id           INTEGER PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
    name              TEXT,
    bio               TEXT    NOT NULL DEFAULT '',
    -- JSON: [{"kind":"github","url":"https://github.com/…"}], checked by src/profileLinks.ts
    links             TEXT    NOT NULL DEFAULT '[]',
    accent            TEXT    NOT NULL DEFAULT 'lime',
    published         INTEGER NOT NULL DEFAULT 0 CHECK (published IN (0, 1)),
    show_certificates INTEGER NOT NULL DEFAULT 0 CHECK (show_certificates IN (0, 1)),
    show_progress     INTEGER NOT NULL DEFAULT 0 CHECK (show_progress IN (0, 1)),
    -- Set by hand to take a profile and its links offline; saving again does not undo it.
    hidden            INTEGER NOT NULL DEFAULT 0 CHECK (hidden IN (0, 1)),
    updated_at        INTEGER NOT NULL DEFAULT (unixepoch())
) STRICT;
