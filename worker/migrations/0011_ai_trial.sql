-- The free taste of the AI tutor (`src/aiRoutes.ts`): a few answers for an account without Pro.
--
-- Only adds. The count is for the life of the account, not per day, so it has its own table; nothing
-- of what was asked or answered is stored.

CREATE TABLE ai_trial (
    user_id  INTEGER PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
    messages INTEGER NOT NULL DEFAULT 0
) STRICT;

-- How many of a day's answers were free ones, for their own ceiling (`AI_TRIAL_DAILY_TOTAL`).
ALTER TABLE ai_usage_total ADD COLUMN trial_messages INTEGER NOT NULL DEFAULT 0;
