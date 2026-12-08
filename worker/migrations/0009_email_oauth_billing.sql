-- Email, Google sign-in and paid entitlements, for every Mastery app at once.
--
-- Username and password stay the way to sign up: an email address is optional, and an account
-- without one keeps working exactly as before. An address is required for exactly two things,
-- resetting a forgotten password and buying something (a receipt and a refund need somewhere to go),
-- and in both cases only once it is verified.
--
-- Only adds columns, tables and indexes. Nothing is rebuilt: D1 enforces foreign keys and cannot be
-- told not to, so dropping and recreating `users` would cascade-delete every child row.

-- The address as the person typed it, lowercased and trimmed. Unverified until a link in a mail
-- to it was opened; changing it resets the verification.
ALTER TABLE users ADD COLUMN email TEXT;
ALTER TABLE users ADD COLUMN email_verified_at INTEGER NOT NULL DEFAULT 0;
-- Google's stable account id (`sub`), never the address: an address can change hands, a sub cannot.
ALTER TABLE users ADD COLUMN google_sub TEXT;
-- The Stripe customer this account pays as, once it has paid once. Not a secret.
ALTER TABLE users ADD COLUMN stripe_customer_id TEXT;

-- Unique among VERIFIED addresses only. Anyone can type someone else's address into their own
-- account; if that claimed it, they could keep its owner from ever using it here. Only proving
-- the mailbox claims an address, so the second account to verify it is refused instead.
CREATE UNIQUE INDEX users_verified_email_uq ON users (email) WHERE email_verified_at > 0;
CREATE UNIQUE INDEX users_google_sub_uq ON users (google_sub) WHERE google_sub IS NOT NULL;

-- One-time tokens: email verification, password reset, the Google sign-in state and the code that
-- hands a Google sign-in back to the app. Only the SHA-256 of a token is stored, like a session's,
-- so a leaked dump opens nothing. A token is deleted when it is used, which is what makes it
-- one-time; expired rows are swept whenever a new one is made for the same account.
--
-- `data` holds what a purpose needs besides its owner, as JSON: the address a verification is for
-- (so a token for an address that was changed since is worthless), or a sign-in's PKCE verifier,
-- nonce and where to return to. `user_id` is NULL for a Google sign-in started while signed out.
CREATE TABLE auth_tokens (
    token_hash TEXT    PRIMARY KEY,
    purpose    TEXT    NOT NULL,                  -- 'verify-email' | 'reset-password' | 'oauth-state' | 'oauth-login'
    user_id    INTEGER REFERENCES users(id) ON DELETE CASCADE,
    data       TEXT    NOT NULL DEFAULT '{}',
    created_at INTEGER NOT NULL DEFAULT (unixepoch()),
    expires_at INTEGER NOT NULL
) STRICT;

-- Earns its write: it is how "at most five mails an hour" is counted exactly, and how a password
-- reset revokes every other reset link of the account.
CREATE INDEX auth_tokens_user_idx ON auth_tokens (user_id, purpose, created_at);

-- What an account may use beyond the free tier, one row per account and product (`src/billing.ts`
-- names them: 'hub-pass', 'pro:sql', 'cert:sql:advanced', 'teacher'). Buying the same product
-- twice extends a time-limited one and changes nothing about a lifetime one.
--
-- `expires_at` NULL means forever. A refund or a lost dispute sets `revoked_at` instead of deleting
-- the row, so the history stays readable and a later purchase simply clears it again.
CREATE TABLE entitlements (
    user_id    INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    sku        TEXT    NOT NULL,
    source     TEXT    NOT NULL,                  -- 'stripe' | 'sponsor' | 'grant'
    ref        TEXT,                              -- the Checkout Session that paid for it, or a note
    granted_at INTEGER NOT NULL DEFAULT (unixepoch()),
    expires_at INTEGER,
    revoked_at INTEGER,
    PRIMARY KEY (user_id, sku)
) STRICT, WITHOUT ROWID;

-- Every Checkout Session this Worker opened, and what became of it. The fulfilment is keyed on the
-- session id: a webhook delivered twice, a webhook racing a "restore purchases", and a restore run
-- twice all move the same row from 'open' to 'paid' once, and only that move grants anything.
--
-- `user_id` survives the account as NULL rather than cascading away: the money was taken, and a
-- support request about it needs the row. Nothing else about the person is kept here.
CREATE TABLE purchases (
    session_id        TEXT    PRIMARY KEY,        -- cs_...
    user_id           INTEGER REFERENCES users(id) ON DELETE SET NULL,
    sku               TEXT    NOT NULL,
    amount            INTEGER NOT NULL,           -- minor units, as Stripe reports them
    currency          TEXT    NOT NULL,
    status            TEXT    NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'paid', 'refunded', 'expired')),
    payment_intent_id TEXT,
    created_at        INTEGER NOT NULL DEFAULT (unixepoch()),
    paid_at           INTEGER
) STRICT;

CREATE INDEX purchases_user_idx ON purchases (user_id);
-- A refund names the PaymentIntent, not the session.
CREATE INDEX purchases_payment_intent_idx ON purchases (payment_intent_id) WHERE payment_intent_id IS NOT NULL;

-- Stripe events already handled. Stripe delivers at least once and retries for days, so the id is
-- recorded in the same transaction as the fulfilment it caused; a redelivery finds it and stops.
CREATE TABLE stripe_events (
    id          TEXT    PRIMARY KEY,              -- evt_...
    type        TEXT    NOT NULL,
    received_at INTEGER NOT NULL DEFAULT (unixepoch())
) STRICT, WITHOUT ROWID;
