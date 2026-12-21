-- The AI tutor of Dev Mastery Pro (`src/ai.ts`, `src/aiRoutes.ts`).
--
-- Only adds tables. Nothing here holds what a learner asked or what the tutor answered, except the
-- shared answers in `ai_cache`, which are about a level and never about a person.

-- How much of the daily allowance an account has used, per UTC day. One row per account and day;
-- old days are swept when a new day's first row is written. `messages` counts tutor answers that
-- were generated (a cached answer costs nothing and is not counted), `audio_seconds` the seconds of
-- dictation sent to speech-to-text (the browser's own speech recognition never reaches the Worker).
CREATE TABLE ai_usage (
    user_id       INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    day           TEXT    NOT NULL,              -- 'YYYY-MM-DD', UTC
    messages      INTEGER NOT NULL DEFAULT 0,
    audio_seconds INTEGER NOT NULL DEFAULT 0,
    PRIMARY KEY (user_id, day)
) STRICT, WITHOUT ROWID;

-- The same for everybody together: the emergency brake (`AI_DAILY_MESSAGES_TOTAL`). One row a day.
CREATE TABLE ai_usage_total (
    day           TEXT    PRIMARY KEY,
    messages      INTEGER NOT NULL DEFAULT 0,
    audio_seconds INTEGER NOT NULL DEFAULT 0
) STRICT, WITHOUT ROWID;

-- Answers that do not depend on the person asking: "explain this task differently" for a page as it
-- reads before anything was typed into it. Keyed by a SHA-256 over the model, the prompt version, the
-- app, the language, the kind of request and the page text, so a client that sends invented page text
-- only ever caches an answer for that invented text, never for a real level.
CREATE TABLE ai_cache (
    key        TEXT    PRIMARY KEY,
    answer     TEXT    NOT NULL,
    created_at INTEGER NOT NULL DEFAULT (unixepoch())
) STRICT, WITHOUT ROWID;

CREATE INDEX ai_cache_created_idx ON ai_cache (created_at);
