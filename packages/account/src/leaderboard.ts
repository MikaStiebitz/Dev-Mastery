import type { AccountClient, ApiResult } from "./client";

/**
 * The public leaderboard of a Mastery app but Git (Git Mastery keeps its own client): the board of
 * `/v1/apps/<app>/leaderboard`, and the account-wide switch that hides you from every board.
 *
 * Same contract as `client.ts`: nothing throws, every call returns an `ApiResult`.
 */

export interface LeaderboardEntry {
    /** 1 + the number of listed accounts with a higher score. Ties share a rank. */
    rank: number;
    username: string;
    /** Points: 10 per level, 5 more for three stars. */
    score: number;
    levels: number;
    /** Ids of unlocked achievements, in the app's display order. */
    achievements: string[];
}

export interface LeaderboardProfile {
    /** Account creation, ISO time. */
    since: string;
    score: number;
    levels: number;
    achievements: string[];
}

export interface LeaderboardMe {
    score: number;
    levels: number;
    /** The account has hidden itself from every board. */
    hidden: boolean;
    /** null while hidden or before the first level. */
    rank: number | null;
}

export interface Leaderboard {
    app: string;
    top: LeaderboardEntry[];
    /** Keyed by username, for everyone in `top`. */
    profiles: Record<string, LeaderboardProfile>;
    /** Accounts on the board. */
    total: number;
    generatedAt: string;
    nextRefreshInSeconds: number;
    /** The caller's own standing; null when no (valid) token was sent. */
    me: LeaderboardMe | null;
}

export interface LeaderboardClient {
    app: string;
    /** Public. A token, when given, only adds the caller's own standing. */
    fetch(token?: string): Promise<ApiResult<Leaderboard>>;
    /** The one visibility switch of the account, shared by every app's board. */
    setHidden(token: string, hidden: boolean): Promise<ApiResult<{ hidden: boolean }>>;
}

const BAD_RESPONSE = { ok: false, code: "bad_response", status: 200, retryable: true } as const;

export function createLeaderboardClient(client: Pick<AccountClient, "app" | "call">): LeaderboardClient {
    const path = `/v1/apps/${encodeURIComponent(client.app)}/leaderboard`;
    return {
        app: client.app,
        async fetch(token) {
            const result = await client.call<Leaderboard>(path, { token });
            // A Worker without app boards answers 404 `unknown_app` or `not_found`: the caller treats it as "not available".
            if (!result.ok) return result;
            if (result.app !== client.app || !Array.isArray(result.top)) return BAD_RESPONSE;
            return { ...result, profiles: result.profiles ?? {}, me: result.me ?? null };
        },
        setHidden: (token, hidden) =>
            client.call<{ hidden: boolean }>("/v1/account/leaderboard", { method: "POST", token, body: { hidden } }),
    };
}
