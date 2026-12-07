import { createAccountClient, createLeaderboardClient } from "@mastery/account";

import { ACCOUNT_API_URL } from "~/env";

import { ACCOUNT_APP } from "./accountSync";

/** SQL Mastery's board: this app's `/v1/apps/sql/leaderboard`, and the account's visibility switch. */
export const leaderboardApi = createLeaderboardClient(
    createAccountClient({ baseUrl: ACCOUNT_API_URL, app: ACCOUNT_APP }),
);

/** How many accounts the Worker lists. Mirrors `TOP_COUNT` in `worker/src/leaderboard.ts`. */
export const LISTED = 50;

export interface RivalInput {
    score: number;
    rank: number | null;
    hidden: boolean;
}

export type RivalHint =
    /** Someone is ahead: how far, and who. */
    | { kind: "ahead"; name: string; points: number }
    /** Outside the listed accounts: how far from the last listed one. */
    | { kind: "top"; points: number; count: number }
    /** First place: the lead over the next listed player. */
    | { kind: "lead"; points: number }
    | null;

/**
 * What to say to a player about the people near them, from the list the board already shows. A
 * hidden or unranked player gets no hint: telling someone how to climb a board they left is noise.
 */
export function rivalHint(
    me: RivalInput,
    top: readonly { username: string; score: number }[],
    listed: number = LISTED,
): RivalHint {
    if (me.hidden || me.rank === null || top.length === 0) return null;

    const lowest = Math.min(...top.map(entry => entry.score));
    if (top.length >= listed && me.score < lowest) return { kind: "top", points: lowest - me.score, count: listed };

    const ahead = top.filter(entry => entry.score > me.score);
    if (ahead.length > 0) {
        const nearest = Math.min(...ahead.map(entry => entry.score));
        return {
            kind: "ahead",
            name: ahead.find(entry => entry.score === nearest)!.username,
            points: nearest - me.score,
        };
    }

    const behind = top.filter(entry => entry.score < me.score);
    if (behind.length > 0) return { kind: "lead", points: me.score - Math.max(...behind.map(entry => entry.score)) };
    return null;
}
