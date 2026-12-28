/**
 * The public leaderboard of the other Mastery apps (SQL first): `GET /v1/apps/:app/leaderboard`.
 *
 * Same idea as Git's board (`leaderboard.ts`): nothing is stored for it. The board is an aggregate
 * over `app_progress`, computed on read, cached in memory per app, and served from there, so a level
 * completed costs exactly the writes it always cost.
 *
 * Points are derived from the rows: `APP_POINTS_PER_LEVEL` for every completed level plus
 * `APP_POINTS_THREE_STAR_BONUS` for a three-star one. They match the coins SQL Mastery's shop pays,
 * so the number on the board is a number the learner already knows.
 *
 * Not refereed, like Git's: the Worker cannot replay a query, so a level is a claim. The catalog is
 * finite, so a forger can reach the ceiling of an honest full clear and not past it.
 *
 * Visibility is the account's one switch (`users.leaderboard_hidden`, `POST /v1/account/leaderboard`),
 * shared by every app: hiding yourself hides you everywhere, which is what "one account" means.
 *
 * This file is separate from `db.ts` on purpose: it only reads, and keeps the app boards from
 * growing the file every Mastery app's progress goes through.
 */

import { findApp, type AppDefinition } from "./apps";
import { clientIp, errorResponse, json } from "./http";
import {
    TOP_COUNT,
    buildSnapshot,
    getSnapshot,
    listedAccountIds,
    presentSnapshot,
    rankOf,
    type AggregateRow,
    type Profile,
    type Snapshot,
} from "./leaderboard";
import { leaderboardGate } from "./ratelimit";
import { unlockedSqlAchievements } from "./sqlAchievements";
import type { Env } from "./types";

/** `/v1/apps/:app/leaderboard`, answered before authentication because the board is public. */
export const APP_BOARD_PATH = /^\/v1\/apps\/([^/]+)\/leaderboard$/;

export const APP_POINTS_PER_LEVEL = 10;
export const APP_POINTS_THREE_STAR_BONUS = 5;

/** Achievements are rule sets per app; an app without any shows an empty strip. */
type AchievementsOf = (
    stars: Readonly<Record<string, number>>,
    /** When each level was first done, in ms: badges earned before levels were added are kept. */
    doneAt: Readonly<Record<string, number>>,
) => string[];

const ACHIEVEMENTS: Readonly<Record<string, AchievementsOf>> = {
    sql: unlockedSqlAchievements,
};

const ID_CHUNK = 80;

function chunks<T>(items: readonly T[], size: number): T[][] {
    const out: T[][] = [];
    for (let i = 0; i < items.length; i += size) out.push(items.slice(i, i + size));
    return out;
}

/**
 * Every visible account with at least one level in this app: a histogram row per score, then the top
 * rows in order. Ties go to whoever reached the score first, then by name.
 */
const BOARD_SQL = `WITH totals AS MATERIALIZED (
         SELECT user_id,
                SUM(?3 + (stars = 3) * ?4) AS score,
                COUNT(*)                   AS levels,
                MAX(completed_at)          AS last_at
           FROM app_progress
          WHERE app = ?2
          GROUP BY user_id
     ),
     visible AS (
         SELECT u.id, u.username, u.username_key, t.score, t.levels, t.last_at
           FROM totals t JOIN users u ON u.id = t.user_id
          WHERE u.leaderboard_hidden = 0
     )
     SELECT 'h' AS t, score, COUNT(*) AS n, NULL AS username, 0 AS levels, 0 AS id
       FROM visible GROUP BY score
     UNION ALL
     SELECT 't', score, 0, username, levels, id
       FROM (SELECT id, username, score, levels FROM visible
              ORDER BY score DESC, last_at ASC, username_key ASC
              LIMIT ?1)`;

async function loadProfiles(
    db: D1Database,
    app: string,
    ids: readonly number[],
): Promise<{ profiles: Record<number, Profile>; rowsRead: number }> {
    const profiles: Record<number, Profile> = {};
    let rowsRead = 0;
    const achievementsOf = ACHIEVEMENTS[app] ?? (() => []);

    for (const chunk of chunks(ids, ID_CHUNK)) {
        const marks = chunk.map((_, i) => `?${i + 2}`).join(", ");
        const [users, progress] = await db.batch<Record<string, unknown>>([
            db.prepare(`SELECT id, created_at FROM users WHERE id IN (${marks})`).bind(app, ...chunk),
            db
                .prepare(
                    `SELECT user_id, level_id, stars, completed_at
                       FROM app_progress WHERE app = ?1 AND user_id IN (${marks})`,
                )
                .bind(app, ...chunk),
        ]);
        for (const result of [users, progress]) rowsRead += result?.meta?.rows_read ?? 0;

        const stars = new Map<number, Record<string, number>>();
        const times = new Map<number, Record<string, number>>();
        for (const row of (users?.results ?? []) as { id: number; created_at: number }[]) {
            stars.set(row.id, Object.create(null) as Record<string, number>);
            times.set(row.id, Object.create(null) as Record<string, number>);
            profiles[row.id] = { since: row.created_at, score: 0, levels: 0, achievements: [], bests: {} };
        }
        const rows = (progress?.results ?? []) as {
            user_id: number;
            level_id: string;
            stars: number;
            completed_at: number;
        }[];
        for (const row of rows) {
            const own = stars.get(row.user_id);
            if (!own) continue;
            own[row.level_id] = row.stars;
            times.get(row.user_id)![row.level_id] = row.completed_at * 1000;
        }
        for (const [id, own] of stars) {
            const profile = profiles[id]!;
            const values = Object.values(own);
            profile.levels = values.length;
            profile.score = values.reduce(
                (sum, s) => sum + APP_POINTS_PER_LEVEL + (s === 3 ? APP_POINTS_THREE_STAR_BONUS : 0),
                0,
            );
            profile.achievements = achievementsOf(own, times.get(id)!);
        }
    }

    return { profiles, rowsRead };
}

/** Build one app's snapshot. Read-only throughout; the arcade half stays empty until an app has games. */
export async function loadAppSnapshot(db: D1Database, app: string): Promise<Snapshot> {
    const overall = await db
        .prepare(BOARD_SQL)
        .bind(TOP_COUNT, app, APP_POINTS_PER_LEVEL, APP_POINTS_THREE_STAR_BONUS)
        .all<{ t: "h" | "t"; score: number; n: number; username: string | null; levels: number; id: number }>();

    const buckets: { score: number; count: number }[] = [];
    const top: AggregateRow[] = [];
    for (const row of overall.results ?? []) {
        if (row.t === "h") buckets.push({ score: row.score, count: row.n });
        else if (row.username !== null) {
            top.push({ id: row.id, username: row.username, score: row.score, levels: row.levels });
        }
    }

    const draft = buildSnapshot(buckets, top, new Date(), 0);
    const { profiles, rowsRead } = await loadProfiles(db, app, listedAccountIds(draft));
    return { ...draft, profiles, rowsRead: (overall.meta?.rows_read ?? 0) + rowsRead };
}

async function loadCurrentAccounts(
    db: D1Database,
    ids: readonly number[],
): Promise<Map<number, { username: string; hidden: boolean }>> {
    const out = new Map<number, { username: string; hidden: boolean }>();
    for (const chunk of chunks(ids, ID_CHUNK)) {
        const marks = chunk.map((_, i) => `?${i + 1}`).join(", ");
        const result = await db
            .prepare(`SELECT id, username, leaderboard_hidden AS hidden FROM users WHERE id IN (${marks})`)
            .bind(...chunk)
            .all<{ id: number; username: string; hidden: number }>();
        for (const row of result.results) out.set(row.id, { username: row.username, hidden: row.hidden === 1 });
    }
    return out;
}

/** One account's own total in an app and whether it has hidden itself. Cheap: its own rows. */
async function loadOwnStanding(
    db: D1Database,
    userId: number,
    app: string,
): Promise<{ score: number; levels: number; hidden: boolean }> {
    const row = await db
        .prepare(
            `SELECT COALESCE(SUM(?3 + (p.stars = 3) * ?4), 0) AS score,
                    COUNT(p.level_id)                          AS levels,
                    (SELECT leaderboard_hidden FROM users WHERE id = ?1) AS hidden
               FROM app_progress p WHERE p.user_id = ?1 AND p.app = ?2`,
        )
        .bind(userId, app, APP_POINTS_PER_LEVEL, APP_POINTS_THREE_STAR_BONUS)
        .first<{ score: number; levels: number; hidden: number }>();
    return { score: row?.score ?? 0, levels: row?.levels ?? 0, hidden: (row?.hidden ?? 0) === 1 };
}

/** Whoever the request's bearer token belongs to, or null. Passed in so this file needs no session code. */
export type OptionalAuth = (request: Request, env: Env) => Promise<{ session: { userId: number } } | null>;

/**
 * `GET /v1/apps/:app/leaderboard`. Public, like Git's board, and a bearer token adds the caller's own
 * standing, computed live from their own rows against the cached score histogram.
 */
export async function handleAppLeaderboard(
    request: Request,
    env: Env,
    appId: string,
    authenticate: OptionalAuth,
): Promise<Response> {
    const app: AppDefinition | null = findApp(appId);
    if (!app) return errorResponse("unknown_app", 404, request, env);

    const gate = await leaderboardGate(env, clientIp(request));
    if (!gate.ok) {
        return errorResponse("rate_limited", 429, request, env, { "Retry-After": String(gate.retryAfter) });
    }

    const { snapshot, maxAge } = await getSnapshot(env, Date.now(), () => loadAppSnapshot(env.DB, app.id), app.id);
    const board = presentSnapshot(snapshot, await loadCurrentAccounts(env.DB, listedAccountIds(snapshot)));

    const auth = await authenticate(request, env);
    let me: { score: number; levels: number; hidden: boolean; rank: number | null } | null = null;
    if (auth) {
        const own = await loadOwnStanding(env.DB, auth.session.userId, app.id);
        me = { ...own, rank: own.hidden || own.score <= 0 ? null : rankOf(own.score, snapshot.histogram) };
    }

    return json(
        {
            app: app.id,
            top: board.top,
            profiles: board.profiles,
            total: snapshot.total,
            generatedAt: snapshot.generatedAt,
            nextRefreshInSeconds: maxAge,
            me,
        },
        200,
        request,
        env,
    );
}
