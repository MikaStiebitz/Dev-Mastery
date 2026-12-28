# GitMastery accounts

The optional account API. Username and password; an email address is optional and only needed for
a password reset and for buying something. Google sign-in on top (see "Email, Google and buying").

The game does not need this. GitMastery is a static export on GitHub Pages and stores progress in
`localStorage`; an account only lets someone pick that progress up on another device. If this
Worker is never deployed, or goes down, or the site is built without `NEXT_PUBLIC_ACCOUNT_API_URL`,
the game behaves exactly as it did before accounts existed.

## Deploying it, first time

```bash
cd worker
npm install
npx wrangler login
```

Generate the password pepper and store it. **Write it down somewhere safe first** — it is not
recoverable and not derivable, and losing it makes every existing password unverifiable:

```bash
openssl rand -base64 32
npx wrangler secret put PASSWORD_PEPPER
```

Paste the value at the prompt. Do not pass it with `--value=`; that puts it in your shell history.

The Worker is called `dev-mastery-accounts` (renamed from `gitmastery-accounts` in December 2026; the
D1 database keeps its old name `gitmastery-accounts`, because D1 cannot be renamed).
The database already exists (`gitmastery-accounts`, id in `wrangler.jsonc`). Apply the schema and
deploy (a push to `main` also deploys the Worker through Cloudflare Workers Builds; migrations stay manual):

```bash
npx wrangler d1 migrations apply gitmastery-accounts --remote
npx wrangler deploy
```

The Worker answers at **https://api.devmastery.org** (custom domain, declared in `wrangler.jsonc`)
and still at its old workers.dev URL, which app versions cached before December 2026 call. Set the
custom domain as a **repository variable** (not a secret) named
`ACCOUNT_API_URL` under Settings → Secrets and variables → Actions → Variables, next to the
`CLOUDFLARE_ANALYTICS_TOKEN` that is already there. The deploy workflow passes it to the build as
`NEXT_PUBLIC_ACCOUNT_API_URL`.

Then check it answers:

```bash
curl https://<your-worker-url>/v1/health
```

## Everyday commands

```bash
npm run dev             # local Worker at :8787, against a local D1 file
npm run typecheck
npm test                # the anti-cheat, moderation and classroom tests
npm run deploy
npm run funnel          # where players give up, per level (see "Level funnel" below)
```

Local development needs its own pepper. Create `worker/.dev.vars` (gitignored):

```
PASSWORD_PEPPER="any-long-random-string-for-local-use"
```

Do not also create a `.env` — if `.dev.vars` exists, `.env` is silently ignored and you will spend
an afternoon wondering why an edit had no effect.

To point the site at this local Worker, put `NEXT_PUBLIC_ACCOUNT_API_URL=http://localhost:8787` in
`apps/git-mastery/.env.local`, not in a `.env.local` at the repository root: Next reads env files
from the app's folder, and without the variable the account UI silently stays hidden.

## What is safe to commit

`wrangler.jsonc` is committed, `database_id` and all. That id is not a secret: D1 has no public
endpoint, so it is inert without an account-scoped API token, and `wrangler d1 create` writes it
into your config for you. `account_id` is deliberately absent — `wrangler login` supplies it.

`PASSWORD_PEPPER` is the only real secret, it lives only in Cloudflare's secret store and in
`.dev.vars`, and it has **no fallback default in code**. A deploy that forgets it returns 500 from
every authenticated route, loudly, which is the correct failure: a `?? "dev-secret"` would publish
the production key to a public repository the first time one deploy missed the secret.

Session tokens need no secret at all — they are random values whose SHA-256 is stored — so there is
nothing else here that could leak.

## How the anti-cheat works

The wire protocol has no coins field. Not a validated one, not a signed one — none.

A sync request says what the player _did_ ("cleared intro/3", "bought golden-terminal") and the
server prices it from `src/catalog.ts`. So editing `coins: 999999` in localStorage does not fail
validation; it has nowhere to go. There is no field it could travel in.

The ledger in D1 is append-only with `PRIMARY KEY (user_id, key)`, and **the server builds every
key itself** from a catalog-validated fact. That is what caps the economy: the key space is finite —
one row per level, minigame, shop item and egg — so the most an account can ever mint at the
standard rate is 815 coins: every level, every minigame's advertised reward and the egg, as
`maxEarnableCoins()` in `src/catalog.ts` adds them up. No row is ever worth more than twice its base
(`MAX_COIN_MULTIPLIER`), so 1,630 coins with every row earned doubled. Not "hard to exceed";
arithmetically unable to. The whole shop costs 1,060, so the ceiling is load-bearing rather than
decorative: a full-price player cannot own everything without having played through a doubling.
It holds without the three limited themes too: the permanent items alone cost 820. That matters,
because a limited theme is only on sale a few weeks a year and is charged no more than the balance
can cover, so it cannot be what keeps the ceiling below the shop.
`apps/git-mastery/src/test/worker/catalog-parity.test.ts` checks the numbers in this paragraph
against the catalog, so they cannot go stale.

Accepting a client-chosen `key` would void all of this, which is why `ClientEvent` in `types.ts`
does not have one.

One part of the key space is not the catalog's. A level, minigame or item the site ships before this
Worker knows it is recorded at no reward rather than refused, so a release cannot delete real
progress, and any well-formed stage name makes a new key. Those rows pay nothing, so the ceiling
above does not move, but each is a stored row that every later sync of the account and every
leaderboard refresh reads. An account therefore keeps at most 64 of them (`MAX_UNKNOWN_ROWS` in
`src/ledger.ts`). A further one is answered `unknown_subject` and not stored; the game keeps a fact
answered that way and sends it again, so a real level is banked once the catalog knows it. The count
is repeated inside the INSERT, so requests arriving together cannot pass it, and a ledger is never
longer than the catalog's keys (83 today) plus those 64.

What this does **not** stop: the server has no Git simulator, so it cannot tell a real completion
from a forged POST. Someone who reads this repository can unlock the whole game without playing it.
That is deliberate — the design converts unbounded, trivial cheating (edit one number) into
bounded, deliberate cheating (read the source, forge a request, gain at most what an honest player
could have earned), in a game with no prizes.

## Double XP and seasonal events

Two things double a row's coins, and each is priced by the server from the fact's own timestamp:

- **Double XP**, the shop item, doubles score and coins for seven days from the purchase.
- **A seasonal event** doubles coins only, never score: XP is what the leaderboard ranks, and where
  someone ranks should not depend on the month they played in. The calendar is `SEASONAL_EVENTS` in
  `src/catalog.ts` — Git Birthday (7–13 April), Open Source October (1–31 October) and Code Freeze
  (1–31 December), whole UTC days, start and end inclusive, every year. It is a copy of the game's
  `apps/git-mastery/src/lib/seasonalEvents.ts`, and
  `apps/git-mastery/src/test/worker/seasonal-parity.test.ts` walks both across two years of
  instants, because a disagreement about when December starts would move a signed-in player's
  balance on sync.

They never stack. A row's coins are priced at the _larger_ of the two multipliers, not their product,
so an event during Double XP is still 2x, not 4x, and the ceiling above is the one Double XP alone
always implied. Imported history (the first merge of an anonymous save) is priced at 1x, as before.
`multiplier` on a ledger row records the coin multiplier, i.e. what `coins_delta` was priced at; score
needs no column of its own because `score_delta` is stored as paid. Before events existed the two
were always equal, so every older row already means exactly this and no migration is needed.

Each event sells one limited terminal theme (`frost-terminal`, `confetti-terminal`,
`lantern-terminal`, 80 coins each). The game only offers one while its event runs, but the server
does not refuse one bought outside the window: it is cosmetic, an honest client already gates it,
and an offline outbox can deliver a purchase made on 31 December days into January. Refusing that
would take a bought theme back off a player who did nothing wrong, to stop a cheat that gains nothing.

For the same reason a limited theme is never refused for want of coins: it costs what the balance
can still cover, up to its price (`isLimitedItem` in `src/catalog.ts`). The client only sells one to a
player who could pay, so a shortfall means the two sides priced the coins differently — typically a
December save merged into a new account, whose history is imported at 1x — and a refusal would delete
a theme that cannot be bought again for up to a year. A regular item can be bought again, so it is
still refused. The balance never goes below zero and purchases only remove coins, so neither the
ceiling nor the leaderboard moves.

When a signed-in balance can still move on sync: the game and the Worker price a fact by the same
rule at the same instant, so an ordinary sync changes nothing. The instant can differ, though. Imported
history is priced at 1x. And the watermark below clamps a fact forward, which can carry it out of its
window: a device that played offline on 31 December and syncs after another device already synced on
1 January, or a device clock running ahead of the server's in the first minutes of an event. The
clamp wins on purpose — pricing by the claimed time would let any fact be backdated into any event
since the account was created — so in those cases the balance drops by the doubled share.

What backdating can do: a fact's time is clamped to no earlier than the account's creation or the last
fact it synced, and no later than now. A forged client that has not synced since November can therefore claim its
January levels happened in December and be paid 2x for them — exactly what Double XP would have paid,
and still inside the 1,630 ceiling. That is the same bounded, deliberate cheating as everything above.

**Deploy the Worker before the site.** The sites deploy on every push to `main`, and so does this Worker
(Cloudflare Workers Builds on the `worker/` folder; `npm run deploy` here still works by hand). D1
migrations are never applied automatically: apply them before the merge that needs them. A site that knows about seasonal events talking to a Worker that does
not would pay double locally while the old Worker prices every in-window fact at 1x, so each signed-in
balance would drop by ten coins per level on the next sync — and the old Worker does not know the
limited themes either, so it would grant them for nothing and the balance would jump back up. Ship the
Worker first, then merge the site; with an event running, do it the same day.

## Stars, ranks and the leaderboard

None of these touch the ledger, so none of them can move the coin ceiling above.

- **Ranks** and **achievements** are derived on the client from the save. Nothing is stored for them.
- **Stars** (`level_stars`, migration `0002`) rate how cleanly a level was solved. Cosmetic and unpriced,
  so the table holds claims, not ledger rows. Only two- and three-star results are sent, one row per
  level at most, written when first earned or improved. The upsert's `WHERE excluded.stars >
level_stars.stars` makes a non-improving write a no-op, so a replay costs no written rows. Claims for
  levels the catalog does not know are dropped.
- **The leaderboard** (`GET /v1/leaderboard`) writes nothing. It has an overall board (XP), an arcade board
  per minigame and an all-games arcade total. Each listed player carries their unlocked achievements, and
  the response has a small profile per listed player (since, XP, levels, achievements, arcade bests), so
  opening a profile in the UI needs no second request. Everything is built from tables that already exist:
  `SUM(score_delta)` over the ledger for the overall board (one scan), `minigame_best` for the arcade
  boards (a small table), and the listed players' own rows for their achievements. Achievements are
  computed in `src/achievements.ts`, and `apps/git-mastery/src/test/worker/achievements-parity.test.ts` runs
  the game's and the Worker's rules over the same generated saves so a badge cannot differ between your
  screen and the board. The levels shown for a player are levels the catalog has, counted the same way:
  rows kept at no reward for content this Worker does not know are not levels. A tie on the overall
  board goes to whoever reached the score first, which is the time of the last row that added score,
  so a theme bought later does not move anyone back. The snapshot is kept in memory for an hour; if a
  refresh fails, the previous snapshot is served and the next try waits a minute. The only write the
  board ever causes is
  a player flipping the opt-out switch (`POST /v1/account/leaderboard`, column `users.leaderboard_hidden`).
  Accounts are visible by default, with the notice shown at registration. Hiding takes effect at once: each
  response re-checks the (at most ~100) listed accounts by primary key, so a stale snapshot never shows
  someone who has opted out or still shows an old name.
- **Arcade scores are clamped.** `minigame_best` is reported by the client, so `MINIGAME_SCORE_CEILING` in
  `src/catalog.ts` holds the highest score each game can produce (derivations in the comment), and a
  `bests` value above it is clamped. Unknown game ids are dropped. Ties on a board go to whoever set the
  score first (`achieved_at`, migration `0003`). A best is only written when it improves, so resending all
  of them on every sync no longer rewrites every row.

What the board costs: one scan of `events` per refresh per Worker isolate, i.e. roughly (ledger rows) x
(refreshes per day). The refresh interval is `LEADERBOARD_TTL_SECONDS` (default 3600, minimum 60) and is
stretched automatically so one isolate stays under `LEADERBOARD_DAILY_READ_BUDGET` (default 1,000,000 rows
a day) as the table grows: the board gets staler instead of the site getting slower. Isolates do not share
the cache, so this is a per-isolate bound, not a global one. D1's free read quota is a hard stop that
takes logins down with it, so watch `rows_read` after launch.

What it is not: **refereed**. The Worker cannot replay a level or a minigame run, so both are claims, and
a forged request can reach the top of a board. The design caps how far: one score per level and a finite
set of levels, and a ceiling per minigame, so forging reaches the best an honest run could score and no
higher, with ties ordered by who got there first. Treat the boards as friendly competition, which is also
what the page says. Stars are left off the boards for the same reason.

Deploying it: apply the migrations (`0002` and `0003`) first (`npx wrangler d1 migrations apply gitmastery-accounts --remote`),
then deploy. The new rate-limit binding `RL_LEADERBOARD_IP` is optional and fails open like the others.

## Level funnel: where players give up

`POST /v1/telemetry` collects an anonymous funnel per level, so the levels that lose people can be
found and reworked first: how many players start a level, open its hints, reset it, clear it, or
leave without clearing it, and how far into the level's objectives they got before they left.
`npm run funnel` turns it into a ranked table.

It is not part of the account system and does not touch D1. It writes to a Workers Analytics Engine
dataset, which has its own free quota, so it can never spend the 100k written rows a day that saving
progress depends on. It needs no secret and is routed before the pepper check.

### What is collected, and what is not

One data point per event. The event kinds are `start`, `hint` (the hints panel was opened),
`reset`, `complete` and `abandon`. Each carries:

| Column               | Meaning                                                                                      |
| -------------------- | -------------------------------------------------------------------------------------------- |
| `index1`             | `stage/level`, e.g. `rebase/3`                                                               |
| `blob1`–`blob6`      | kind, stage, level, UI language, `terminal` or `visual`, course the player picked            |
| `double1`            | visible seconds spent on the level in this tab (a hidden tab does not count)                 |
| `double2`, `double3` | commands entered, commands the star rating counts as mistakes                                |
| `double4`            | 1 if the hints panel was opened during the attempt                                           |
| `double5`            | first objective not yet done, from 0 (`hint`, `reset`; `abandon`: furthest reached), else -1 |
| `double6`            | stars, on `complete`                                                                         |
| `double7`, `double8` | 1 and the replaced abandon's objective, when an event supersedes an earlier abandon          |
| `double9`            | schema version (1)                                                                           |

**Not collected:** no user or account id, no session or device id, no random per-visit token, no
IP address, no user agent, no cookies, no URL, no typed commands. The Worker sees the IP only as the
rate limiter's in-memory key; `src/funnelEvents.ts` has no field any of these could travel in, and
`test/telemetry.test.ts` checks that none reaches the dataset. Analytics Engine keeps data for three
months.

**Privacy signals switch it off.** There is no consent prompt: on the production site the funnel
runs for every visitor whose browser does not object, which is why it collects nothing that could
identify anyone. The game sends nothing when the browser sends Global Privacy Control or Do Not
Track, when the build has no `NEXT_PUBLIC_ACCOUNT_API_URL`, or in a development build or on
`localhost`. Its only storage is a small `sessionStorage` record per level, which dies with the tab.

A level counts once per tab session: a reload continues the attempt instead of starting another,
and a level that was already cleared is a replay and not tracked at all. A browser has no reliable
"leaving for good" event, only "the page is now hidden", which every tab switch fires too. So the
game sends an abandon when the page is hidden, and if the player comes back, the clear (or a later
abandon from further in) carries `double7 = 1` and supersedes it. The report subtracts those, so
every attempt nets out to exactly one clear or one abandon, stuck at the objective where the player
really stopped. That objective is the furthest the attempt reached: a reload, a reset or coming back
to the level later sets the level up again and puts its checklist back to the start, and without
this every reload would move the level's "stuck at" to objective 1.

Leaving a level inside the game settles only after five seconds, because the level page can drop a
level and show it again a moment later (React StrictMode remounts it, and "Next level" briefly shows
the previous level while the router loads the new URL); coming straight back is not giving up.

### What it costs

A first attempt at a level is two data points (start, then clear or abandon), plus one if the hints
were opened, plus one for each time the tab was hidden after making progress, plus resets (at most
five per attempt). Typically two to four, so a player clearing a whole course of about twenty
levels writes sixty to eighty. The free plan's 100,000 data points a day cover roughly 25,000 to 50,000
level attempts a day. The game never waits on a write, so reaching the ceiling can only cost funnel
rows, never gameplay or saving. A report run is two SQL queries against a free allowance of 10,000
a day.

The worst case is someone writing on purpose. The endpoint is anonymous, so the per-IP limiter
`RL_TELEMETRY_IP` is what bounds that, and it counts data points, not requests: 60 a minute per
address and Cloudflare location. One address can therefore write at most 86,400 a day, under the
quota, so a single script cannot blank a day's funnel on its own; it would take two addresses about
fourteen hours. Many addresses at once can, as with any anonymous endpoint, and the cost is still
only that day's funnel rows. Each request also counts towards the Worker's own request allowance,
like any other call to the account API; the game sends one request per batch, about one to three
per level played.

### Turning it on

The binding is already in `wrangler.jsonc` (`LEVEL_FUNNEL`, dataset `gitmastery_level_funnel`), with
an optional per-IP limiter `RL_TELEMETRY_IP` (60 data points a minute; a player writes one or two a
minute, so a classroom of about thirty behind one address still fits; it fails open like the
others). Deploy:

```bash
npx wrangler deploy
```

There is nothing to create by hand: the dataset appears with the first data point written. The site
needs nothing new either; it sends to the same `NEXT_PUBLIC_ACCOUNT_API_URL` the accounts use. To
switch the funnel off, delete the `analytics_engine_datasets` block and deploy: the endpoint then
answers 204 and discards everything, and the game cannot tell the difference.

### Reading it

Create a token for the SQL API: [API tokens](https://dash.cloudflare.com/profile/api-tokens) →
**Create Token** → **Create Custom Token**, one permission, **Account** → **Account Analytics** →
**Read**, limited to this account. The account id is on the Workers overview page.

```bash
cd worker
export CLOUDFLARE_ACCOUNT_ID=<account id>
export CLOUDFLARE_API_TOKEN=<that token>
npm run funnel                     # last 30 days, Markdown
npm run funnel -- --days 14        # any window up to 90 days
npm run funnel -- --json > funnel.json
npm run funnel -- --min-starts 50  # rank only levels with at least 50 starts
```

The report needs Node 22.18 or later, because it runs `src/funnelReport.ts` straight from
TypeScript. It ranks levels by an attention score: 60% the share of starts that gave up, 25% the
share that opened the hints, 15% failed commands per clear (five or more counts as the maximum). It
also shows the clear rate, the median and average time to clear, and the objective most abandons
stopped at. Levels with fewer than 20 starts (`--min-starts`) are listed as "not enough data"
instead of ranked, because two players leaving a level says nothing yet. Counts are weighted by
`_sample_interval`, since Analytics Engine samples at high volume.

### Trying it locally

`wrangler dev` accepts `POST /v1/telemetry` but discards Analytics Engine writes. To see what the
game sends, build or run the site with `NEXT_PUBLIC_ACCOUNT_API_URL` set, open it on `localhost`,
opt in once in the browser console, and watch the network panel for `/v1/telemetry`:

```js
localStorage.setItem("gitgud-funnel-dev", "1");
```

Events leave in one request about two seconds after the last one, so a start shows up a moment after
the level opens. An abandon from leaving a level inside the game waits five seconds more for the
level to come back. One from closing or reloading the page leaves at once by `sendBeacon`, after the
page is gone: turn on "Preserve log" to see it.

The flag only lifts the "not a production build of the real site" rule; Global Privacy Control and
Do Not Track still switch everything off.

## Signing in and changing the account

- **Guessing a password.** Eight wrong passwords for one name within 15 minutes lock that name for
  15 minutes (`login_attempts` in D1, exact everywhere), on top of the per-location limiters
  `RL_LOGIN_USER` and `RL_LOGIN_IP`. Deleting the account asks for the password too and counts
  against the same eight, so a stolen session cannot guess it there without limit. A locked name
  answers `429 rate_limited` with `Retry-After`, also for names that do not exist.
- **Signing in does not judge the name again.** Registering and renaming check a name against the
  reserved names and the word lists; signing in only folds it to its key. A name that was fine when
  it was taken and is reserved or filtered today still signs in.
- **"Is this name free?"** (`POST /v1/auth/check-username`) uses the registration limiter
  `RL_REGISTER_IP` with a counter of its own, so the questions a sign-up form asks while someone
  types do not use up the registrations of a class behind one school address.
- **Changing the account.** Password, username, leaderboard visibility, reset and delete are counted
  per account on `RL_CLASS_WRITE` (30 a minute, counter `account:write:<id>`, apart from the
  teacher's writes) and answer `429 rate_limited` beyond it. Each of them writes rows, and D1's daily
  write quota is shared by every player.
- **Request bodies.** At most 16 KB (4 KB for the funnel), counted in bytes while reading, so a body
  without a declared length is not read to the end first. The progress routes (`/v1/sync`,
  `/v1/apps/:app/*`, `/v1/extras/:app`) answer `413 payload_too_large` for one that is too large and
  `400 malformed` for one that is not JSON; the account and class routes refuse both with their
  usual 400.

## Classrooms

Teachers make a class from any mix of levels, students join it with a code, and the teacher sees how
far each student got. Like the leaderboard, a class reads progress that already exists. It is never
a second copy of it, and it cannot touch the ledger or the coin ceiling.

- **Roles.** Every account states at registration whether it learns or teaches (`users.role`,
  migration `0004`). Accounts from before then, and registrations from older clients that send no
  role, are students. Teachers still play and sync like anyone else; the role only decides who may
  create classes (teachers) and who may join them (students). `POST /v1/account/role` switches it,
  and refuses with `owns_classes` while a teacher still owns classes and with `member_of_classes`
  while a student is still in one (a teacher's screens list only the classes they teach, so those
  would drop out of sight). Both guards sit inside the UPDATE, as the role checks sit inside the
  INSERTs that create and join a class, so a switch racing a create or a join cannot both win.
- **What is stored.** A class is one row in `classes` (name, note, the ordered level list as JSON,
  `sequential`, `join_open`, `due_at`, and `graph_visible`/`graph_interactive` and `visual_mode` (migration
  `0005`), which the student's browser applies to the commit graph and the cards board on the class's
  levels) and one row per member in
  `class_members`. Those rows are
  all a class ever writes: written when the class is created or its settings change, one when a
  student joins, deleted when they leave or the class goes. Playing a level writes exactly what it
  wrote before classes existed. `src/classroom.ts` holds the rules
  (codes, limits, validation) as a pure module, `src/classes.ts` the routes, `src/db.ts` the SQL.
- **Join codes.** Eight characters from a 31-letter alphabet without I, L, O, 0 or 1, drawn with
  `crypto.getRandomValues` and rejection sampling (bytes 248 to 255 are thrown away rather than
  folded onto the first letters), inserted with `ON CONFLICT(code) DO NOTHING` and redrawn on a
  collision, at most five times. That is about 40 bits, so the throttles on joining and previewing
  are there against load, not guessing. A new code stops the old one at once; closing joining keeps
  the code and refuses newcomers, while existing members are untouched.
- **The dashboard.** For its owner, `GET /v1/classes/:id` runs two statements in one batch: the
  members with their cursor, and the members' `events` and `level_stars` rows for the class's
  levels. The levels go in as one JSON parameter that `json_each` unpacks, so each member's ledger is
  probed by primary key once per class level. Nobody's ledger is scanned, no statement runs per
  member, and nothing binds one parameter per level (D1 allows 100 per statement). The tests assert
  that the statement count does not grow with the class and that both query plans use only indexes.
- **Privacy.** A student sees the class, its note, its levels and the teacher's username, and never
  another student. The teacher sees each member's username and their progress on the class's
  levels only: when each was first cleared, its stars, which class level the student is on right
  now and when they last cleared one of them. Where they play outside the class, and when, stays
  out: the cursor counts only while it is on a class level, and never with its time, which is the
  time of the last sync (an arcade game, a purchase or a sign-in sets it too). Not their score, coins, purchases, arcade results or any other level. Progress
  made before joining counts, which the join page says before anyone joins. Asked about by anyone
  else, a class answers `class_not_found`, word for word what a class that does not exist answers,
  so the sequential ids reveal nothing. Leaving, being removed, deleting a class and deleting an
  account all take the membership rows with them (`ON DELETE CASCADE`).
- **Limits.** 30 classes per teacher, 200 members per class, 20 classes per student, 120 levels per
  class, names of 1 to 60 characters, notes of up to 500. Each cap is checked inside the INSERT that
  would cross it (`INSERT ... SELECT ... WHERE (SELECT COUNT(*) ...) < cap`), so two students taking
  the last seat at once cannot both get it. Names and notes are stored in NFC with control and format
  characters removed, except the zero-width joiner and non-joiner that Persian words and emoji need.
  `apps/git-mastery/src/test/worker/classroom-parity.test.ts` checks the client's copy of the
  limits, the alphabet, code normalisation and the level list against this Worker.

What a dashboard load costs: about 4 rows read per member, plus about 3 per class level a member has
cleared. Measured in local D1, a class of 30 students and 20 levels with every level cleared and
starred reads about 2,000 rows; the largest Git class the limits allow (200 students, all 62 levels,
all cleared) about 38,000 by that arithmetic (34,000 was measured when the game had 55 levels), under
1% of the daily 5M. The cost follows the class and never the number of
accounts, but it is paid on every load: a dashboard refreshed once a minute through a six-hour school
day is 360 loads, about 700,000 rows for that class of 30, and more than the whole daily quota for
the largest one. So the teacher's Progress tab refreshes itself every 3 minutes, only while the
browser tab is visible (plus once on coming back to it, if the last load is older than that), and
stops refreshing itself after 90 minutes in which nobody touched the page; the refresh button always
works. For the class of 30 students and 20 levels that is at most 20 loads, about 40,000 rows, per
hour on screen, and a dashboard left open on a projector stops after about 30 loads (60,000 rows).
The largest class would read about 760,000 rows an hour, which is what the idle stop is for. The
timing lives in `apps/git-mastery/src/components/classroom/teacher/autoRefresh.ts` in the game. The
client's manners are not the bound, though: `RL_CLASS_READ` lets one account open a class (and save
one, since a save answers with the dashboard) 12 times a minute, so a script cannot loop the largest
dashboard faster than about 460,000 rows a minute per account. `GET /v1/classes` reads each class an
account teaches plus its member range for the count, and each class it has joined.

Deploying it: apply migration `0004` **before** deploying the Worker that uses it. The new Worker
reads `users.role` with every session, so the other order turns every signed-in request into a 500
until the migration lands.

```bash
npx wrangler d1 migrations apply gitmastery-accounts --remote
npx wrangler deploy
```

The new rate-limit bindings are optional and fail open like the others: `RL_CLASS_JOIN` (namespace
1006, 10 a minute: joining per account), `RL_CLASS_WRITE` (1007, 30 a minute: a teacher's writes and
role switches, per account; changes to the account itself use the same limiter with a counter of
their own, see "Signing in and changing the account"), `RL_CLASS_PREVIEW` (1008, 120 a minute:
previewing a code per IP, sized for a whole class opening the invite link from one school address)
and `RL_CLASS_READ` (1009, 12 a minute: opening or saving a class, per account).

## Other apps (SQL Mastery)

One account serves every Mastery app. Identity is shared: registration, sign-in, sign-out, the
password, the username, the role and deleting the account are the routes above, unchanged, and their
answers keep carrying Git's `state` for the deployed Git client. Another app ignores that `state`
and asks for its own progress under `/v1/apps/:app`. Every app on one origin shares one token
(`dev-mastery-token`, `dev-mastery-username`, `dev-mastery-role` in `localStorage`, see
`packages/account/src/session.ts`): under devmastery.org one sign-in or sign-out holds for the hub and
every app. A standalone domain (sqlmastery.app, gitmastery.me) is its own origin and signs in on its
own. A session's end is pushed back to the full `SESSION_TTL_DAYS` while it is used (at most one
write a day per session), so an active player is not signed out. Like Git, the app shows no account
UI at all unless it was built with `NEXT_PUBLIC_ACCOUNT_API_URL`.

| Route                        | Body                                                    | Answer                              |
| ---------------------------- | ------------------------------------------------------- | ----------------------------------- |
| `GET /v1/apps/:app/state`    |                                                         | `{ app, levels, cursor }`           |
| `POST /v1/apps/:app/sync`    | `{ levels: [{ id, stars, at }], cursor? }`, at most 100 | `{ app, levels, cursor, rejected }` |
| `POST /v1/apps/:app/reset`   |                                                         | `{ app, levels: {}, cursor: null }` |
| `POST /v1/apps/:app/attempt` | `{ level, mistakes, wrong, hinted, startedAt }`         | `204`, stored or not                |

`levels` in an answer is `{ [levelId]: { stars: 1 | 2 | 3, at: ISO 8601 } }`, and `cursor` is a level
id or `null`. A sync entry may also say how the completion went (`mistakes`, `wrong`, `hinted`,
`seconds`), and `attempt` reports an unsolved level the same way; both feed the teacher's class
statistics, and an attempt is stored only for a member of a class that follows the level. All four
need the bearer token (`401 unauthorized` without one), carry the same CORS
headers as every route, and spend the same per-account `RL_SYNC_USER` budget as `/v1/sync`
(`429 rate_limited`, `Retry-After: 10`). A spent D1 quota answers `503 storage_quota_exhausted`.

- **The app leaderboard** (`GET /v1/apps/:app/leaderboard`, `src/appBoard.ts`) is public like Git's
  and writes nothing: an aggregate over `app_progress`, cached per app in memory (same TTL and read
  budget as Git's board), re-checked against current names and visibility on every read. Points are
  10 per level plus 5 for three stars (the coins SQL Mastery's shop pays); a token adds the caller's
  own live standing (`me`). Each listed player carries their achievements, computed from their rows
  by `src/sqlAchievements.ts`, which `apps/sql-mastery/src/test/achievements.test.ts` holds equal to
  the game's own rules. Visibility is the account's one switch, `POST /v1/account/leaderboard`, so
  hiding in one app hides in every app. No migration.
- **Which apps.** `:app` must be in the registry in `src/apps.ts`: today `sql`, `agentic`, `api`,
  `frontend`, `python`, `terminal`, `rust`, `math`, `robotics` and `network`. What this section says
  about SQL holds for each of them. Git and every unknown id answer `404 unknown_app`. Git is left out on purpose: its progress is the ledger
  behind `/v1/sync`, which prices levels and feeds the leaderboard and the classrooms. The reverse
  holds too: **an app other than Git must never write through `/v1/sync`.** The ledger would accept
  its levels at zero reward, and they would show up in Git's `completedLevels`, inflate the
  leaderboard's level count and grow the ledger every Git sync reads.
- **What a sync may claim.** Level ids must be in the app's catalog (`src/catalogs/<app>.ts`). A
  well-formed id that is not (a level the site shipped before this Worker learned of it) is answered
  in `rejected` and not stored; the client keeps it and sends it again later, so the order of deploys
  loses nothing. A malformed entry (an id that is not lowercase words joined by dashes, stars outside
  1 to 3, a time that does not parse), more than 100 entries or a malformed cursor refuse the whole
  body with `400 malformed`; a body over 16 KB is `413 payload_too_large`. Repeats of one id in a
  request are merged. Times from the future are clamped to now, and times before 2024 to 2024. An
  absent or `null` cursor leaves the stored one alone, so a fresh device cannot erase another
  device's position; a cursor outside the catalog is ignored.
- **Stars and times.** Stars only ever go up. The stored time is the first completion: the earliest
  `at` any device has sent for that level, in whole seconds. The upsert's `WHERE` makes a resend that
  changes neither a no-op, so a client sending everything it has costs reads, not writes.
- **Storage.** Migration `0006` adds `app_progress (user_id, app, level_id, stars, completed_at)` and
  `app_cursor (user_id, app, level_id, updated_at)`, both `STRICT, WITHOUT ROWID` with the primary key
  leading with `(user_id, app)`, so a sync writes one row per improved level and nothing else. There
  is deliberately no `CHECK` on `app`: SQLite can only change a CHECK by rebuilding the table, and a
  rebuild of a table other tables reference cascades its deletes in D1. Which apps exist is the
  registry's decision, and a new app needs no migration. The migration also adds `classes.app`
  (default `'git'`), which says which app a class teaches (see the next point).
- **Classes.** Every class belongs to one app. The `/v1/classes` routes take it from `?app=`
  (`?app=sql`); no `app`, or `app=git`, is Git, which is every request the Git client sends, so Git's
  routes and answers are byte for byte what they were. An app outside the registry is
  `404 unknown_app`. A class of another app does not exist for these routes: it is never listed,
  opened, changed or left through them (`404 class_not_found`). Only the two routes that start from a
  code say where the code belongs: `GET /v1/classes/preview` and `POST /v1/classes/join` answer
  `409 { error: "wrong_app", app }`, checked before membership, and nothing is joined. Every class of
  another app carries `app` in its answers, and the list carries it too, which is how the client
  tells this Worker from an older one that ignores `?app=` (it then shows "server outdated" rather
  than Git's classes). An SQL class with no level list follows the whole SQL catalog, in catalog
  order, and its dashboard reads `app_progress` and `app_cursor` for that app only. The caps
  (classes per teacher, classes per student) and the role are shared by all apps.
- **Resetting.** `POST /v1/apps/:app/reset` deletes that app's rows for the account and nothing
  else. `POST /v1/account/reset` stays Git only and never touches another app's progress.
- **Deleting the account deletes every app's progress.** `DELETE /v1/account` cascades to
  `app_progress` and `app_cursor` as well as to Git's rows. The delete dialog of every app has to say
  so. A password change signs out every device of every app, for the same reason.
- **Reserved names.** `mastery`, `devmastery` and every app's name (`sqlmastery`, `pythonmastery`,
  `terminalmastery` and so on, in any spelling: keys are folded, so `sql-mastery` is `sqlmastery`)
  are reserved like `gitmastery`; the list is `RESERVED` in `scripts/gen-wordlists.mjs`. An existing
  account keeps its name, and only new claims are refused: signing in looks a name up without
  judging it again (`usernameKey` in `src/moderation/username.ts`), so its owner still gets in. To
  see who holds one:
  `SELECT username FROM users WHERE username_key IN ('devmastery', 'mastery', 'sqlmastery')`.
- **The catalog.** `src/catalogs/<app>.ts` is a copy of the game's level ids, not an import, because
  the Worker bundles nothing from the apps. Each app's `src/test/worker-catalog.test.ts` (for one,
  `apps/sql-mastery/src/test/worker-catalog.test.ts`) fails as soon as the two differ, so a new
  level is added to both in the same change.

Deploying it, in this order:

```bash
# 1. A backup, and a Time Travel bookmark to come back to.
npx wrangler d1 export gitmastery-accounts --remote --output=backup-before-0006.sql
npx wrangler d1 time-travel info gitmastery-accounts
# 2. The migration, before the Worker that reads it. It only adds tables and a column, so the
#    Worker running now keeps working on the new schema.
npx wrangler d1 migrations apply gitmastery-accounts --remote
# 3. The Worker.
npx wrangler deploy
```

Deployed the other way round, Git keeps working, but every `/v1/apps` route answers 500 until the
migration lands.

**Which sites may sign in** is `ALLOWED_ORIGINS` in `wrangler.jsonc`: `https://gitmastery.me`,
`https://sqlmastery.app` and `https://devmastery.org` (the hub, which serves every app under its
own path), each with its `www.` host. A site on a new domain cannot sign in until its exact origin
is added there and the Worker redeployed; preview URLs (`*.pages.dev`, `*.workers.dev`) never match
an exact list, so sign-in does not work on previews. Local development needs nothing: any dev
server on `localhost` is allowed by the localhost rule whenever the Worker runs under `wrangler dev`.

## Account extras: exams, certificates, the SQL shop and arcade

Level progress was the only thing that followed an account, so a second browser showed every level
but no certificates, no bought SQL items and no arcade scores. `GET` and `POST /v1/extras/:app`
(`src/extrasRoutes.ts`; `:app` is `git` or any app in the registry of `src/extras.ts`) carry the
rest, in one JSON document per account and app in `app_extras` (migration 0008). The client sends
everything it has and adopts the answer, which is the merge of both sides, so one request pulls and
pushes.

- **Cosmetic claims, so a merge is enough.** Nothing here is priced, ranked or read by a leaderboard
  (Git's coins, shop and minigames stay in the ledger). The server enforces the shape (known course,
  item and game ids, bounded sizes) and one rule: every part only grows. A pass is an OR, a best score
  or a count the larger, a first date the earlier, a list the union (`src/extras.ts`). A request that
  adds nothing writes no row.
- **What is in it.** Exam results per course; earned certificates (`kept`) and the date each was first
  issued, never the name it was issued to; SQL only: the shop's owned items (not which theme is on)
  and the arcade's best, plays and paid flag per game.
- **Ids are copies.** `src/extras.ts` lists the courses, shop items and arcade games, and
  `packages/account/src/extras.ts` holds the client's copy of the merge. A parity test in
  `packages/account/test/extras-parity.test.ts` runs both on random documents, and each app's
  `extrasSync` test compares its own ids with this registry, so a new course, item or game is added in
  the same change on both sides. An id the Worker does not know is dropped, not refused.
- **Resetting Git** (`POST /v1/account/reset`) also removes the Git exam results from the document,
  because the game clears them locally and a merge would otherwise bring them back; earned
  certificates stay, as on the device. Resetting SQL leaves its extras alone, as it does locally.
  Deleting the account removes the rows (cascade).
- **Deploy order is the usual one:** migration, then Worker, then the sites. A site deployed first just
  gets 404 from the route and carries on; it syncs once the Worker is there.

## Email, Google and buying

Migration `0009` adds four things to the account, all optional and all off until configured. Pricing
and the free tier are explained in `docs/pricing.md` at the repository root.

**Email** (`src/accountRoutes.ts`, `src/mail.ts`, `src/pages.ts`). An account may add an address
(password re-confirmed); a mail with a link confirms it. Verified addresses are unique, unverified
ones are not, so nobody can block an address by typing it. "Forgot password" answers the same for
every address and mails only a verified one. Links open `/account/verify-email` and
`/account/reset-password` on this Worker; the token is in the fragment, and the page acts only on a
button press, because mail scanners open every link. Tokens are SHA-256-hashed and single-use;
mails are capped at five an hour per account (exact, in D1) on top of the `RL_MAIL_*` limiters.

Mails sent: confirm address, reset password, password changed, address changed (to the old address),
account deleted, and the Pro thank-you. Notices go only to a verified address. Replies go to
`EMAIL_REPLY_TO` (support@devmastery.org), so that address needs Email Routing to a real inbox.

Setup: onboard `devmastery.org` under Cloudflare Email Service > Email Sending (it adds the DNS
records), keep `EMAIL_FROM` on that domain. Email Sending works on the Workers Free plan (a daily
quota shows in the dashboard). Without the `send_email` binding the routes answer
`email_unavailable`.

**Sign in with Google, GitHub or Apple** (`src/oauth.ts`, what differs per provider in
`src/oauthProviders.ts`). Authorization code flow run by the Worker for every app, with state, PKCE
(Google, GitHub) and a nonce (Google, Apple). The app gets a two-minute one-time code in the URL
fragment and posts it to `/v1/auth/oauth/exchange` for a normal session, together with a random value
it keeps in its own storage (`bind`), so a sign-in or link started in one browser cannot be finished
in another. An address match never signs into an existing account: linking happens from a signed-in
account. Only the provider's account id and a verified address are stored; usernames are made up
(`learner` and digits). Google's id lives in `users.google_sub`, GitHub's and Apple's in
`oauth_identities` (migration `0018`). `GET /v1/auth/providers` tells the apps which buttons to show:
a provider appears once its variables and its secret are set, GitHub and Apple also only once `0018`
is applied.

| Provider | Set up at | Vars in `wrangler.jsonc` | Secret | Callback (all under `https://api.devmastery.org`) |
| -------- | --------- | ------------------------ | ------ | ------------------------------------------------- |
| Google | Google Cloud, OAuth client "Web application" | `GOOGLE_CLIENT_ID` | `GOOGLE_CLIENT_SECRET` | `/v1/auth/google/callback` |
| GitHub | github.com/settings/developers, OAuth app | `GITHUB_CLIENT_ID` | `GITHUB_CLIENT_SECRET` | `/v1/auth/github/callback` |
| Apple | Apple Developer: App ID, Services ID, key | `APPLE_CLIENT_ID` (the Services ID), `APPLE_TEAM_ID`, `APPLE_KEY_ID` | `APPLE_PRIVATE_KEY` (the whole `.p8` file) | `/v1/auth/apple/callback` |

`npx wrangler secret put <NAME>` sets a secret. The GitHub and Apple secrets are not in
`secrets.required`, so a deploy without them works and only hides the button; for `wrangler dev` add
them to `secrets.required` locally or pass them with `--var`. Mail to Apple's private relay addresses
needs `devmastery.org` and `no-reply@devmastery.org` registered as email sources in the Apple
developer account.

**Buying** (`src/billing.ts`, `src/billingRoutes.ts`, `src/stripe.ts`). Stripe Checkout with inline
prices from `src/billing.ts`, one-time payments, Managed Payments (Stripe as merchant of record) when
`STRIPE_MANAGED_PAYMENTS` is `"true"`. One product, `pro` (5 €); the old `hub-pass` grant counts as Pro. Checkout needs only a signed-in account:
Stripe asks for the receipt address itself (a verified address is filled in). After the first paid
webhook the buyer gets a thank-you mail. Only the signed webhook or "restore purchases" grants: both
read the session from Stripe, and both move the purchase row from `open` to `paid` once, which is the
only thing that writes an entitlement. A full refund or a dispute revokes it.

**Test keys never sell in production.** The Worker sells only with a live key (`sk_live_`), unless
the var `STRIPE_ALLOW_TEST_MODE` is `"true"` (set it in `.dev.vars` or on a staging Worker, never in
`wrangler.jsonc`). With a sandbox key in production the catalog says `enabled: false`, Checkout
answers `billing_unavailable`, and sandbox webhook events (`livemode: false`) are ignored, so
Stripe's test card cannot buy real Pro. While the shop is closed, the apps lock nothing: the Pro
locks switch on only once the catalog says `enabled: true`.

The Google and Stripe secrets are listed under `secrets.required` in `wrangler.jsonc`, so `wrangler dev`
reads them from `.dev.vars` and `wrangler deploy` refuses to run until each is set. Set them before
the first deploy of this code.

Already set up (2026-12-09): Stripe account "Dev Mastery" in the Mikkon Studios organisation
(sandbox with Managed Payments, the webhook below, customer portal), Google Cloud project
`dev-mastery-517200` with the OAuth client (publishing status "Test": only listed test users can
sign in until the app is published, which needs a privacy policy link), and Email Sending for
`devmastery.org`.

Setup, in test mode first:

```bash
npx wrangler secret put STRIPE_SECRET_KEY        # sk_test_...
npx wrangler secret put STRIPE_WEBHOOK_SECRET    # whsec_... of the endpoint below
```

In the Stripe dashboard (test mode): accept Managed Payments under Settings > Managed Payments, add a
webhook endpoint `https://api.devmastery.org/v1/billing/webhook` with API version
`2026-08-26.dahlia` (the one `src/stripe.ts` pins) and the events `checkout.session.completed`,
`checkout.session.async_payment_succeeded`, `checkout.session.async_payment_failed`,
`checkout.session.expired`, `charge.refunded` and `charge.dispute.created`, and turn on the customer
portal (Settings > Billing > Customer portal). Locally, `stripe listen --forward-to
localhost:8787/v1/billing/webhook` prints a `whsec_` for `.dev.vars`.

Granting by hand (a GitHub sponsor of $8 or more gets Pro, a school paid by invoice):

```bash
npx wrangler d1 execute gitmastery-accounts --remote --command \
  "INSERT INTO entitlements (user_id, sku, source, ref) SELECT id, 'pro', 'sponsor', 'github:<login>' FROM users WHERE username_key = '<folded username>' ON CONFLICT(user_id, sku) DO UPDATE SET revoked_at = NULL"
```

## The AI tutor (Pro)

`src/ai.ts` (prompt, limits, cache key) and `src/aiRoutes.ts` (routes). Accounts with Pro get the tutor; other accounts get a few free answers, once.

    GET  /v1/ai/status       Pro?, today's allowance and what is left
    POST /v1/ai/chat         { app, mode, language, page, messages, … } -> server-sent events
    POST /v1/ai/transcribe   raw audio (WebM/Ogg/MP4) -> { text }, only for browsers without speech recognition;
                             ?language= (left out: detected) and ?app= (the subject's words)

| mode                                  | for                    | what it is                                                                                                       | counts as |
| ------------------------------------- | ---------------------- | ---------------------------------------------------------------------------------------------------------------- | --------- |
| `chat` `hint` `explain` `plan` `quiz` | everybody (trial: few) | a question, a hint, the task in other words, what to practise next, one quiz question                            | 1         |
| `session`                             | Pro                    | a talk with a goal, `session: { kind, turn }`: `interview` (5 questions, then feedback) or `teach` (3 questions) | 1 a turn  |
| `review`                              | Pro                    | a look at the learner's own `code` or error message                                                              | 2         |
| `round`                               | Pro                    | five multiple-choice questions as JSON; on a level shared by everybody (`variant` 0 to 3)                        | 3         |

`spoken: true` asks for an answer to be read aloud: short, no Markdown, one question at the end.

- Model: Workers AI, `AI_MODEL` (empty = Gemma 4 26B). Its thinking is switched off; a measured answer costs about
  8 neurons, so the free 10,000 neurons a day cover roughly 1,000 answers. Past that, Workers Paid bills
  $0.011 per 1,000 neurons.
- Limits (vars): `AI_DAILY_MESSAGES_PER_USER` (30), `AI_DAILY_MESSAGES_TOTAL` (2000, the brake for everybody),
  `AI_DAILY_AUDIO_SECONDS_PER_USER` / `_TOTAL`, and `AI_MONTHLY_MESSAGES_PER_USER` (300 per calendar month, UTC;
  0 = none). Pro bought before `AI_MONTHLY_LIMIT_FROM` has no monthly limit. Both counts are reserved before the model runs and given back if
  it fails. Set the total to 0 to switch the tutor off without a deploy of the apps.
- Free trial: `AI_TRIAL_MESSAGES` (2) answers per account without Pro, for good (`ai_trial`), all free answers of a
  day capped by `AI_TRIAL_DAILY_TOTAL` (300). 0 switches it off. Speech to text and the Pro modes above stay Pro only.
- The system prompt is the server's alone; page text and the learner's attempt go in as fenced material. The rule
  that matters: in a level the tutor never gives the solution.
- "Explain this task" and a level's practice round for a page nobody typed into are cached in `ai_cache` for 30
  days and cost nothing the next time.
- Nothing a learner asks or is told is stored or logged, only the daily counts (`ai_usage`, kept until the month is over).
- Migration `0010_ai_tutor.sql` must be applied (`npm run migrate:remote`) before the Worker with these routes
  serves traffic; without it only the AI routes fail.
- Migration `0011_ai_trial.sql` adds the trial. Without it the Worker behaves as before (Pro only).

## Things that will cost you an afternoon if you do not know them

- **PBKDF2 is capped at 100,000 iterations in production, and the cap is not enforced locally.**
  `wrangler dev`, Miniflare and vitest all happily run 600,000; production throws
  `DOMNotSupportedError` on the first registration. `src/crypto.ts` uses 50,000 and a test asserts
  it stays under the cap. `node:crypto.pbkdf2` is not a way around it — same check.
- **`crypto.subtle.timingSafeEqual` throws on a length mismatch** rather than returning false, so a
  truncated stored hash would 500 the login endpoint. `verifyPassword` checks lengths first.
- **D1's free daily limits became hard failures on 2026-09-01** (5M rows read, 100k written, per
  account, resetting at 00:00 UTC). The Worker returns `storage_quota_exhausted` and the client
  keeps its queue rather than discarding progress. Every index costs an extra written row on every
  insert, which is why `events` has none beyond its primary key.
- **`COLLATE NOCASE` and SQLite's `lower()` are ASCII-only**, so neither can make usernames unique
  case-insensitively for non-ASCII input. Folding happens in JS, into `username_key`.
- **`PRAGMA foreign_keys = OFF` silently does nothing** in D1 — it returns success and changes
  nothing. Cascades always apply.

## Moderation word lists

`src/moderation/wordlists.ts` is generated. Edit `scripts/gen-wordlists.mjs` — which holds the
curated additions, the reserved names and the false-positive exclusions — and regenerate:

```bash
node scripts/gen-wordlists.mjs
```

Source data is [LDNOOBW](https://github.com/LDNOOBW/List-of-Dirty-Naughty-Obscene-and-Otherwise-Bad-Words),
CC-BY-4.0, kept as a devDependency so its licence stays out of the runtime tree.

The filter will occasionally reject a real name. `test/username.test.ts` has a list of surnames it
must not reject — add to it when someone reports one, then add the fragment to `NAME_WHITELIST`.
Renaming someone by hand is one query:

```sql
UPDATE users SET username = 'NewName', username_key = 'newname' WHERE username_key = 'oldname';
```

### SQL Mastery uses the same funnel

SQL Mastery reports to the same endpoint and dataset, so nothing new has to be created. Its events
carry `app: "sql"` and the level's id, and the Worker accepts only ids it also accepts for progress
sync (`src/catalogs/sql.ts`), so a new level is counted as soon as it is listed there. Its rows differ
from Git's in three places: `index1` is `sql:<level id>`, `blob2` is the course, `blob3` the level's
place in the course (from 1), and the rows add `blob7` (`sql`) and `blob8` (the level id). Git's rows
are unchanged and have no `blob7`, so the report tells the two apart with it.

```bash
npm run funnel -- --app sql           # SQL Mastery; without --app it is Git Mastery
npm run funnel -- --app sql --days 14
```

The SQL site sends only when it was built with `NEXT_PUBLIC_ACCOUNT_API_URL` (the deploy workflow
already sets it), and obeys the same privacy signals. `https://sqlmastery.app` is already in
`ALLOWED_ORIGINS`.

Python Mastery and Rust Mastery report the same way, with `app: "python"` and `app: "rust"`
(`FUNNEL_APPS` in `src/funnelEvents.ts`), and `npm run funnel -- --app python` or `--app rust`
reads them. An app that is not in that list is refused, not counted as Git.

Deploy order: the Worker first, then the site. A site that is live before the Worker is new only
loses its funnel events (an old Worker answers 400 and the game never reads it); nothing else breaks.

## Public certificate pages (Pro)

`GET /v1/certificates` lists what the account reported as earned through `/v1/extras/:app`,
`POST` and `DELETE /v1/certificates/share` publish and take down a page, and
`GET /v1/certificates/public/:id` is what a visitor of the link sees (no session). The server cannot
confirm a pass (exams run in the browser), so nothing may call these certificates verified. A page
shows a name only if the owner typed one, and is hidden while the account has no Pro. Migration
`0013_certificate_shares.sql`; without it nothing can be published and every public page is 404.

## The supporter board

`GET /v1/supporters` is the board on the hub's home page: Pro members and supporters who entered a
name, as `{ name, kind }`. Having Pro puts nobody on it; `POST /v1/supporters/me` `{ name, code? }`
does, `DELETE` takes the name off again, `GET` answers the account's own entry. An account without Pro
needs a supporter code (`src/supporterCode.ts`). An entry disappears with a refund or the account. To
take a name off by hand, set `hidden = 1` on its `supporter_wall` row. Migration
`0016_supporter_wall.sql`; without it the board is empty and nobody can enter.

## Public profiles

`GET /v1/profiles/:username` is the profile page at `devmastery.org/u/?name=…`; `GET`, `POST` and
`DELETE /v1/profile/me` are its owner's side. Publishing needs Pro; a supporter without Pro may save
links only, which show on their Hall of Fame entry. Links are never taken over as typed
(`src/profileLinks.ts`): a handle is turned into the site's own address, a website has to be plain
https with a domain. Name and bio go through the same word filter as other public names. To take a
profile and its links offline, set `hidden = 1` on its row. Migration `0017`: apply it before the
merge that needs it; until then there are no profiles and the board works as before.

## Paid course packs (Pro)

The paid levels are not in this repository. Each course is one JavaScript module in the private R2
bucket `dev-mastery-pro` (`packs/<app>/<course>.js`), built and uploaded by the private content
repository with `packages/account/tools/pack.mjs`. `GET /v1/content/:app/:course` hands it to a signed-in
account that has Pro; `?have=<ETag>` answers 204 when the client's copy is current.

Create the bucket once, before the first deploy with this binding, and give it no public access:

```bash
npx wrangler r2 bucket create dev-mastery-pro
```

## The "what's new" feed

`GET /v1/feed` (JSON) and `GET /v1/feed.xml?lang=de|en` (RSS), shown on devmastery.org/agentic/news.
An hourly cron looks at one source of `src/feed/sources.ts` (first-party RSS feeds and GitHub release
lists), and Gemma 4 on Workers AI writes a two-sentence summary in German and English from the title
and excerpt (measured: about 5.5 neurons an item). Relevance 4 or 5 goes live by itself, the rest is
stored with status `review`. Only title, link and our summary are shown.

Needs migration `0014_feed.sql`; until it is applied the cron does nothing and the feed is empty.
`FEED_ENABLED=""` stops fetching, `FEED_DAILY_ITEMS` caps new items a day, and an optional
`GITHUB_TOKEN` secret raises GitHub's limit if the log shows `feed source failed ... 403`.

By hand, with `npx wrangler d1 execute gitmastery-accounts --remote --command "..."`:

```sql
-- waiting for a look
SELECT id, source, title, relevance FROM feed_items WHERE status = 'review' ORDER BY id DESC LIMIT 20;
-- show one, or take one down
UPDATE feed_items SET status = 'live' WHERE id = 1;
UPDATE feed_items SET status = 'hidden' WHERE id = 1;
-- news that may have overtaken a lesson, last 30 days
SELECT course, title, url FROM feed_items WHERE course <> '' AND relevance >= 4
  AND published_at > unixepoch() - 30 * 86400 ORDER BY course;
-- new tools that could belong in the directory
SELECT title, url FROM feed_items WHERE category = 'tool' AND published_at > unixepoch() - 30 * 86400;
```

### The directory's link check

The same hourly run opens three links of `src/catalogs/directory.ts` (the addresses of the app's directory), so that each
is seen about once a day, and reads the latest release of the entries that are a GitHub repository.
`GET /v1/directory` serves the result, and the directory page shows it. Only 404 and 410 count as
gone; a refusal or an outage keeps the last answer. It needs the same migration and the same switch.

```sql
SELECT id, datetime(checked_at, 'unixepoch') FROM directory_checks WHERE ok = 0;
```
