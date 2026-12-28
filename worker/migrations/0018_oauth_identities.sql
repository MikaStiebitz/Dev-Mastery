-- Sign in with GitHub and with Apple, next to Google.
--
-- Google's id stays in `users.google_sub` (migration 0009). The newer providers get rows here
-- instead of one more column each, so `users` and every query on it stay as they are: the Worker
-- runs unchanged with or without this table, and only offers GitHub and Apple once it exists.
--
-- `sub` is the provider's stable account id (GitHub's numeric id, Apple's `sub`), never an address or
-- a login name: those can change hands. Nothing else the provider says is stored here.
CREATE TABLE oauth_identities (
    provider   TEXT    NOT NULL,                  -- 'github' | 'apple'
    sub        TEXT    NOT NULL,
    user_id    INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    created_at INTEGER NOT NULL DEFAULT (unixepoch()),
    PRIMARY KEY (provider, sub)
) STRICT, WITHOUT ROWID;

-- One account of each provider per user. Also how the profile lists them without a scan.
CREATE UNIQUE INDEX oauth_identities_user_uq ON oauth_identities (user_id, provider);
