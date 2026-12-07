/**
 * The arcade's games as data: ids, rewards and clocks. No React here, so the shop can count arcade
 * coins (lib/shop.ts must stay importable from the layout) and tests can read the rules.
 */

export type ArcadeGameId = "clause-order" | "bug-hunt" | "result-guess" | "join-detective";

export interface ArcadeGame {
    id: ArcadeGameId;
    difficulty: "easy" | "medium" | "hard";
    /** Paid once, for the first finished run that scores. */
    coins: number;
    /** The clock of each round. */
    seconds: number;
}

export const ARCADE_GAMES: readonly ArcadeGame[] = [
    { id: "clause-order", difficulty: "easy", coins: 10, seconds: 30 },
    { id: "bug-hunt", difficulty: "medium", coins: 20, seconds: 30 },
    { id: "result-guess", difficulty: "medium", coins: 20, seconds: 40 },
    { id: "join-detective", difficulty: "hard", coins: 30, seconds: 45 },
];

export function findGame(id: string): ArcadeGame | undefined {
    return ARCADE_GAMES.find(game => game.id === id);
}

/** Everything the arcade can ever pay. */
export function maxArcadeCoins(): number {
    return ARCADE_GAMES.reduce((sum, game) => sum + game.coins, 0);
}

// ── What this device has played ──────────────────────────────────────────────

export const ARCADE_KEY = "sql-mastery-arcade";

export interface ArcadeRecord {
    best: number;
    plays: number;
    /** The reward was paid (the first run that scored above zero). */
    paid: boolean;
}

export interface ArcadeState {
    version: 1;
    games: Readonly<Partial<Record<ArcadeGameId, ArcadeRecord>>>;
}

export const EMPTY_ARCADE: ArcadeState = { version: 1, games: {} };

export function parseArcade(raw: string | null): ArcadeState {
    if (!raw) return EMPTY_ARCADE;
    try {
        const parsed = JSON.parse(raw) as { version?: unknown; games?: unknown };
        if (parsed.version !== 1 || !parsed.games || typeof parsed.games !== "object") return EMPTY_ARCADE;
        const games: Partial<Record<ArcadeGameId, ArcadeRecord>> = {};
        for (const [id, value] of Object.entries(parsed.games as Record<string, unknown>)) {
            const game = findGame(id);
            const record = value as Partial<ArcadeRecord> | null;
            if (!game || !record || typeof record !== "object") continue;
            const best = Number.isFinite(record.best) ? Math.max(0, Math.round(record.best as number)) : 0;
            const plays = Number.isFinite(record.plays) ? Math.max(0, Math.round(record.plays as number)) : 0;
            games[game.id] = { best, plays, paid: record.paid === true };
        }
        return { version: 1, games };
    } catch {
        return EMPTY_ARCADE;
    }
}

/** Coins the arcade has paid on this device. */
export function arcadeCoins(state: ArcadeState): number {
    return ARCADE_GAMES.reduce((sum, game) => sum + (state.games[game.id]?.paid ? game.coins : 0), 0);
}

export interface ArcadeRun {
    gameId: ArcadeGameId;
    score: number;
    /** The best score before this run. */
    previousBest: number;
    /** Coins this run paid: the game's reward on its first scoring run, otherwise 0. */
    coinsEarned: number;
}

/** Records a finished run. Pure: the store saves the state this returns. */
export function withRun(
    state: ArcadeState,
    gameId: ArcadeGameId,
    score: number,
): { state: ArcadeState; run: ArcadeRun } {
    const game = findGame(gameId);
    const clean = Math.max(0, Math.round(score));
    const previous = state.games[gameId];
    const pays = Boolean(game) && !previous?.paid && clean > 0;
    const record: ArcadeRecord = {
        best: Math.max(previous?.best ?? 0, clean),
        plays: (previous?.plays ?? 0) + 1,
        paid: previous?.paid === true || pays,
    };
    return {
        state: { version: 1, games: { ...state.games, [gameId]: record } },
        run: { gameId, score: clean, previousBest: previous?.best ?? 0, coinsEarned: pays ? (game?.coins ?? 0) : 0 },
    };
}
