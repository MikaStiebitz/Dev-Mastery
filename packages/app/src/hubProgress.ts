import { MASTERY_APPS, type MasteryAppEntry, type ProgressLocation } from "./registry";

/**
 * Every app's progress as one small summary, for the hub: from the saves on this device (under the
 * hub, /git, /sql and the rest share the hub's origin, so their localStorage is readable there) and,
 * when signed in, from the account.
 *
 * Read only, never written, and anything unexpected counts as "nothing played". The save formats
 * belong to the apps (Git's ProgressManager, the framework's `progress.ts`); `ProgressLocation.format`
 * says which reader applies.
 */

export interface ProgressSnapshot {
    levels: number;
    /** Git: coins. Every other app: stars. */
    points: number;
    pointsKind: "coins" | "stars";
    /** When the save last changed, ms since the epoch, or 0 when unknown. */
    at: number;
}

export type ProgressByApp = Readonly<Record<string, ProgressSnapshot | null>>;

function parseJson(raw: string | null): unknown {
    if (!raw) return null;
    try {
        return JSON.parse(raw) as unknown;
    } catch {
        return null;
    }
}

function isObject(value: unknown): value is Record<string, unknown> {
    return typeof value === "object" && value !== null && !Array.isArray(value);
}

function time(value: unknown): number {
    if (typeof value !== "string") return 0;
    const ms = Date.parse(value);
    return Number.isFinite(ms) ? ms : 0;
}

/** Git Mastery's save (or the Worker's `/v1/state`): `completedLevels` maps a stage to its cleared level numbers. */
export function summarizeGitSave(save: unknown): ProgressSnapshot | null {
    if (!isObject(save) || !isObject(save.completedLevels)) return null;
    let levels = 0;
    for (const list of Object.values(save.completedLevels)) {
        if (Array.isArray(list)) levels += new Set(list.filter(n => typeof n === "number")).size;
    }
    if (levels === 0) return null;
    const coins =
        typeof save.coins === "number" && Number.isFinite(save.coins) ? Math.max(0, Math.floor(save.coins)) : 0;
    return { levels, points: coins, pointsKind: "coins", at: time(save.lastSavedAt) };
}

/** A level-based save (SQL Mastery and every `defineApp` app), or the Worker's `/v1/apps/:app/state`. */
export function summarizeLevelSave(save: unknown): ProgressSnapshot | null {
    if (!isObject(save) || !isObject(save.levels)) return null;
    let levels = 0;
    let stars = 0;
    let at = 0;
    for (const record of Object.values(save.levels)) {
        if (!isObject(record)) continue;
        levels += 1;
        if (typeof record.stars === "number" && record.stars >= 1 && record.stars <= 3) stars += Math.floor(record.stars);
        at = Math.max(at, time(record.at));
    }
    if (levels === 0) return null;
    return { levels, points: stars, pointsKind: "stars", at };
}

export function readLocalSnapshot(
    location: ProgressLocation,
    storage: Pick<Storage, "getItem">,
): ProgressSnapshot | null {
    try {
        const save = parseJson(storage.getItem(location.key));
        return location.format === "git" ? summarizeGitSave(save) : summarizeLevelSave(save);
    } catch {
        return null;
    }
}

/** Every app with a save location, read from this device. */
export function readLocalProgress(
    storage: Pick<Storage, "getItem"> | null,
    apps: readonly MasteryAppEntry[] = MASTERY_APPS,
): ProgressByApp {
    const result: Record<string, ProgressSnapshot | null> = {};
    for (const app of apps) {
        result[app.id] = storage && app.progress ? readLocalSnapshot(app.progress, storage) : null;
    }
    return result;
}

/** The app played last, for a "continue" button, or null when nothing was played. */
export function lastPlayedApp(progress: ProgressByApp): string | null {
    let best: string | null = null;
    let bestAt = -1;
    for (const [id, snapshot] of Object.entries(progress)) {
        if (snapshot && snapshot.at > bestAt) {
            best = id;
            bestAt = snapshot.at;
        }
    }
    return best;
}

/** The fuller of two snapshots of the same app (this device and the account converge after a sync). */
export function fuller(a: ProgressSnapshot | null, b: ProgressSnapshot | null): ProgressSnapshot | null {
    if (!a) return b;
    if (!b) return a;
    if (a.levels !== b.levels) return a.levels > b.levels ? a : b;
    return a.points >= b.points ? { ...a, at: Math.max(a.at, b.at) } : { ...b, at: Math.max(a.at, b.at) };
}

/** Every app's save as stored: Git's `completedLevels` shape or the level-based one, null when absent. */
export type SavesByApp = Readonly<Record<string, unknown>>;

export interface AccountProgressResult {
    ok: boolean;
    /** True when the server said the session is over (401): the caller should forget it. */
    expired: boolean;
    progress: ProgressByApp;
    /** The same answers unsummarized, for the hub's detailed overview (per level, with times). */
    saves: SavesByApp;
}

/**
 * Every live app's progress in the account, one request per app, in parallel. An app that fails
 * (offline, an older Worker without its routes) is simply null; a 401 marks the session expired.
 */
export async function fetchAccountProgress(options: {
    baseUrl: string;
    token: string;
    apps?: readonly MasteryAppEntry[];
    fetch?: typeof fetch;
}): Promise<AccountProgressResult> {
    const base = options.baseUrl.trim().replace(/\/+$/, "");
    const doFetch = options.fetch ?? globalThis.fetch;
    const apps = (options.apps ?? MASTERY_APPS).filter(app => app.status === "live" && app.accountApp);
    let expired = false;
    let anyOk = false;

    const entries = await Promise.all(
        apps.map(async app => {
            const path = app.accountApp === "git" ? "/v1/state" : `/v1/apps/${encodeURIComponent(app.accountApp!)}/state`;
            try {
                const response = await doFetch(`${base}${path}`, {
                    headers: { Authorization: `Bearer ${options.token}` },
                });
                if (response.status === 401) {
                    expired = true;
                    return [app.id, null, null] as const;
                }
                if (!response.ok) return [app.id, null, null] as const;
                const payload: unknown = await response.json();
                anyOk = true;
                if (app.accountApp === "git") {
                    const state = isObject(payload) ? payload.state : null;
                    return [app.id, summarizeGitSave(state), state] as const;
                }
                return [app.id, summarizeLevelSave(payload), payload] as const;
            } catch {
                return [app.id, null, null] as const;
            }
        }),
    );
    return {
        ok: anyOk && !expired,
        expired,
        progress: Object.fromEntries(entries.map(([id, summary]) => [id, summary])),
        saves: Object.fromEntries(entries.map(([id, , save]) => [id, save ?? null])),
    };
}
