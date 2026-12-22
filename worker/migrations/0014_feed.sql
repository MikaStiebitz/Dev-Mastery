-- The "what's new" feed (src/feed/): news items with our own summary, and per source when it was
-- last looked at. Holds no personal data.
CREATE TABLE feed_items (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    url TEXT NOT NULL UNIQUE,
    source TEXT NOT NULL,
    title TEXT NOT NULL,
    published_at INTEGER NOT NULL,
    created_at INTEGER NOT NULL,
    summary_en TEXT NOT NULL DEFAULT '',
    summary_de TEXT NOT NULL DEFAULT '',
    category TEXT NOT NULL DEFAULT 'other',
    course TEXT NOT NULL DEFAULT '',
    relevance INTEGER NOT NULL DEFAULT 0,
    -- live: shown; review: waits for a person; hidden: taken down by hand.
    status TEXT NOT NULL CHECK (status IN ('live', 'review', 'hidden'))
);

CREATE INDEX feed_items_live ON feed_items (status, published_at DESC);
CREATE INDEX feed_items_created ON feed_items (created_at);

CREATE TABLE feed_sources (
    name TEXT PRIMARY KEY,
    etag TEXT NOT NULL DEFAULT '',
    checked_at INTEGER NOT NULL
);

-- The directory's daily link check (src/directory/). tried_at: last look; checked_at: last look that
-- told us something (0: none yet), which is where ok and the date on the page come from.
CREATE TABLE directory_checks (
    id TEXT PRIMARY KEY,
    tried_at INTEGER NOT NULL,
    checked_at INTEGER NOT NULL DEFAULT 0,
    ok INTEGER NOT NULL DEFAULT 1,
    version TEXT NOT NULL DEFAULT ''
);
