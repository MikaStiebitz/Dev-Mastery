-- Public certificate pages (a Pro perk). One per account, app and course; the id is the link.
-- `name` is only what the owner typed to be shown, never the certificate name kept on the device.
CREATE TABLE certificate_shares (
    id         TEXT PRIMARY KEY,
    user_id    INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    app        TEXT NOT NULL,
    course     TEXT NOT NULL,
    name       TEXT,
    issued_at  TEXT,
    created_at INTEGER NOT NULL DEFAULT (unixepoch()),
    UNIQUE (user_id, app, course)
) STRICT;
