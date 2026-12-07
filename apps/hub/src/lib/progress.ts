"use client";

import { useEffect, useState } from "react";

/**
 * What the visitor has already played, read from the games' own saves.
 *
 * Under the hub, /git and /sql are the same origin as this page, so their localStorage is readable
 * here. The keys and shapes belong to the games (Git Mastery's ProgressManager, SQL Mastery's
 * src/lib/progress.ts); this file only reads them, never writes, and treats anything unexpected as
 * "nothing played". On a game's own domain the save lives on that domain, so the hub cannot see it,
 * which is fine: then it simply shows "not started".
 */

export const GIT_PROGRESS_KEY = "git-game-progress";
export const SQL_PROGRESS_KEY = "sql-mastery-progress";

export interface GameProgress {
    levels: number;
    /** Git: coins. SQL: stars. */
    points: number;
    /** When the save last changed, as ms since the epoch, or 0 when unknown. */
    at: number;
}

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

/** Git Mastery: `completedLevels` maps a stage to the level numbers cleared in it. */
export function readGitProgress(raw: string | null): GameProgress | null {
    const save = parseJson(raw);
    if (!isObject(save) || !isObject(save.completedLevels)) return null;
    let levels = 0;
    for (const list of Object.values(save.completedLevels)) {
        if (Array.isArray(list)) levels += new Set(list.filter(n => typeof n === "number")).size;
    }
    if (levels === 0) return null;
    const coins =
        typeof save.coins === "number" && Number.isFinite(save.coins) ? Math.max(0, Math.floor(save.coins)) : 0;
    return { levels, points: coins, at: time(save.lastSavedAt) };
}

/** SQL Mastery: `levels` maps a level id to its first completion (stars, time). */
export function readSqlProgress(raw: string | null): GameProgress | null {
    const save = parseJson(raw);
    if (!isObject(save) || !isObject(save.levels)) return null;
    let levels = 0;
    let stars = 0;
    let at = 0;
    for (const record of Object.values(save.levels)) {
        if (!isObject(record)) continue;
        levels += 1;
        if (typeof record.stars === "number" && record.stars >= 1 && record.stars <= 3)
            stars += Math.floor(record.stars);
        at = Math.max(at, time(record.at));
    }
    if (levels === 0) return null;
    return { levels, points: stars, at };
}

export type SavedProgress = Readonly<Record<"git" | "sql", GameProgress | null>>;

const NOTHING: SavedProgress = { git: null, sql: null };

export function readSavedProgress(storage: Pick<Storage, "getItem"> | null): SavedProgress {
    if (!storage) return NOTHING;
    try {
        return {
            git: readGitProgress(storage.getItem(GIT_PROGRESS_KEY)),
            sql: readSqlProgress(storage.getItem(SQL_PROGRESS_KEY)),
        };
    } catch {
        return NOTHING;
    }
}

/** The game played last, for the hero's "continue" button, or null when nothing was played. */
export function lastPlayed(progress: SavedProgress): "git" | "sql" | null {
    const { git, sql } = progress;
    if (git && sql) return sql.at > git.at ? "sql" : "git";
    return git ? "git" : sql ? "sql" : null;
}

/**
 * The saves on this device. The first render (and the static HTML) is always "nothing played", so the
 * page hydrates without a mismatch; the effect then fills in what is stored, and follows other tabs.
 */
export function useSavedProgress(): SavedProgress {
    const [progress, setProgress] = useState<SavedProgress>(NOTHING);
    useEffect(() => {
        const read = () => {
            let storage: Storage | null = null;
            try {
                storage = window.localStorage;
            } catch {
                storage = null;
            }
            setProgress(readSavedProgress(storage));
        };
        read();
        const onStorage = (event: StorageEvent) => {
            if (event.key === null || event.key === GIT_PROGRESS_KEY || event.key === SQL_PROGRESS_KEY) read();
        };
        window.addEventListener("storage", onStorage);
        // Coming back from a game with the back button can restore this page from the bfcache.
        window.addEventListener("pageshow", read);
        return () => {
            window.removeEventListener("storage", onStorage);
            window.removeEventListener("pageshow", read);
        };
    }, []);
    return progress;
}
