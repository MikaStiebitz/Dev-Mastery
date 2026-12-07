import type { ApiResult } from "./client";

/**
 * Account extras for every Mastery app: what an app keeps on a device besides level progress, so a
 * second browser shows it too. Final-exam results, earned certificates, the SQL shop's bought items
 * and the SQL arcade's scores.
 *
 * The Worker is the authority (`worker/src/extras.ts`, `/v1/extras/:app`); this file is the client's
 * half. Two rules shape it, both the level sync's:
 *
 * 1. Everything only grows. A pass is never taken back, a best score never drops, a bought item never
 *    disappears, so this device and the account are merged, never one replacing the other, and a
 *    sync can send everything it has every time. The merge below is a copy of the Worker's, and
 *    `test/extras-parity.test.ts` keeps the two the same.
 * 2. Gameplay never waits for the network. The app writes localStorage as it always did; the engine
 *    here uploads afterwards, and a dead Worker, a Worker that predates the routes or no account at
 *    all look the same from the player's side.
 */

export interface ExtrasApp {
    /** The id in the URL: `git` or `sql`. */
    readonly id: string;
    /** Courses that have a final exam, which is also the set of certificates, in the app's order. */
    readonly courses: readonly string[];
    /** Shop items that can be owned, in the shop's order. Empty for an app whose shop is in its ledger. */
    readonly shopItems: readonly string[];
    readonly arcadeGames: readonly string[];
}

export interface ExamRecord {
    /** Passed at least once. Never goes back to false. */
    passed: boolean;
    /** ISO time of the first pass. */
    passedAt?: string;
    /** Most tasks ever solved in one attempt, and out of how many. */
    bestSolved: number;
    total: number;
    attempts: number;
    /** Fastest passing attempt in ms (Git keeps it, SQL does not). */
    bestPassDurationMs?: number;
    /** The most recent attempt, so a retake can draw other tasks. */
    lastTaskIds: string[];
    lastSolved?: number;
    lastPassed?: boolean;
}

export interface ArcadeRecord {
    best: number;
    plays: number;
    /** The reward was paid once; it is never paid again. */
    paid: boolean;
}

export interface Extras {
    exams: Record<string, ExamRecord>;
    certificates: {
        /** Courses whose certificate was earned: once earned, kept. */
        kept: string[];
        /** Course → the date its certificate was first issued. Never the name it was issued to. */
        issued: Record<string, string>;
    };
    shop: { owned: string[] };
    arcade: Record<string, ArcadeRecord>;
}

export function emptyExtras(): Extras {
    return { exams: {}, certificates: { kept: [], issued: {} }, shop: { owned: [] }, arcade: {} };
}

function earlierDate(a: string | undefined, b: string | undefined): string | undefined {
    if (a === undefined) return b;
    if (b === undefined) return a;
    const left = Date.parse(a);
    const right = Date.parse(b);
    if (left === right) return a <= b ? a : b;
    return left < right ? a : b;
}

function mergeExam(a: ExamRecord, b: ExamRecord): ExamRecord {
    // The copy that has seen more attempts knows the latest one; on a tie `a` (this device) wins.
    const latest = b.attempts > a.attempts ? b : a;
    const merged: ExamRecord = {
        passed: a.passed || b.passed,
        bestSolved: Math.max(a.bestSolved, b.bestSolved),
        total: latest.total,
        attempts: Math.max(a.attempts, b.attempts),
        lastTaskIds: [...latest.lastTaskIds],
    };
    const passedAt = earlierDate(a.passedAt, b.passedAt);
    if (passedAt !== undefined) merged.passedAt = passedAt;
    const times = [a.bestPassDurationMs, b.bestPassDurationMs].filter((ms): ms is number => ms !== undefined);
    if (times.length > 0) merged.bestPassDurationMs = Math.min(...times);
    if (latest.lastSolved !== undefined) merged.lastSolved = latest.lastSolved;
    if (latest.lastPassed !== undefined) merged.lastPassed = latest.lastPassed;
    return merged;
}

function mergeArcade(a: ArcadeRecord, b: ArcadeRecord): ArcadeRecord {
    return { best: Math.max(a.best, b.best), plays: Math.max(a.plays, b.plays), paid: a.paid || b.paid };
}

function unionIds(a: readonly string[], b: readonly string[], order: readonly string[]): string[] {
    const all = new Set([...a, ...b]);
    return order.filter(id => all.has(id));
}

/**
 * Two copies combined; the Worker's `mergeExtras`. Commutative, associative and idempotent because
 * every part only grows: a pass or a paid reward is an OR, a best or a count the larger, a first
 * date the earlier, a list the union. Ids the app does not know are dropped.
 */
export function mergeExtras(a: Extras, b: Extras, app: ExtrasApp): Extras {
    const exams: Record<string, ExamRecord> = {};
    for (const course of app.courses) {
        const left = a.exams[course];
        const right = b.exams[course];
        const only = left ?? right;
        if (left && right) exams[course] = mergeExam(left, right);
        else if (only) exams[course] = { ...only, lastTaskIds: [...only.lastTaskIds] };
    }

    const issued: Record<string, string> = {};
    for (const course of app.courses) {
        const date = earlierDate(a.certificates.issued[course], b.certificates.issued[course]);
        if (date !== undefined) issued[course] = date;
    }

    const arcade: Record<string, ArcadeRecord> = {};
    for (const game of app.arcadeGames) {
        const left = a.arcade[game];
        const right = b.arcade[game];
        const only = left ?? right;
        if (left && right) arcade[game] = mergeArcade(left, right);
        else if (only) arcade[game] = { ...only };
    }

    return {
        exams,
        certificates: { kept: unionIds(a.certificates.kept, b.certificates.kept, app.courses), issued },
        shop: { owned: unionIds(a.shop.owned, b.shop.owned, app.shopItems) },
        arcade,
    };
}

/** Whether there is nothing in it. */
export function isEmptyExtras(extras: Extras): boolean {
    return (
        Object.keys(extras.exams).length === 0 &&
        extras.certificates.kept.length === 0 &&
        Object.keys(extras.certificates.issued).length === 0 &&
        extras.shop.owned.length === 0 &&
        Object.keys(extras.arcade).length === 0
    );
}

/** One fixed spelling of a document, for comparing two and for remembering what was last sent. */
export function serializeExtras(extras: Extras, app: ExtrasApp): string {
    return JSON.stringify(mergeExtras(extras, emptyExtras(), app));
}

export function sameExtras(a: Extras, b: Extras, app: ExtrasApp): boolean {
    return serializeExtras(a, app) === serializeExtras(b, app);
}

// ── Reading what the server (or storage) says ────────────────────────────────

const isRecord = (value: unknown): value is Record<string, unknown> =>
    typeof value === "object" && value !== null && !Array.isArray(value);

function count(value: unknown): number | null {
    return typeof value === "number" && Number.isInteger(value) && value >= 0 ? value : null;
}

function text(value: unknown): string | null {
    return typeof value === "string" && value.length > 0 && Number.isFinite(Date.parse(value)) ? value : null;
}

/** One exam record as the Worker spells it, or null for anything else. */
export function toExamRecord(raw: unknown): ExamRecord | null {
    if (!isRecord(raw)) return null;
    const bestSolved = count(raw.bestSolved);
    const total = count(raw.total);
    const attempts = count(raw.attempts);
    if (typeof raw.passed !== "boolean" || bestSolved === null || total === null || attempts === null) return null;
    const record: ExamRecord = {
        passed: raw.passed,
        bestSolved,
        total,
        attempts,
        lastTaskIds: Array.isArray(raw.lastTaskIds)
            ? raw.lastTaskIds.filter((id): id is string => typeof id === "string")
            : [],
    };
    const passedAt = text(raw.passedAt);
    if (passedAt !== null) record.passedAt = passedAt;
    const ms = count(raw.bestPassDurationMs);
    if (ms !== null) record.bestPassDurationMs = ms;
    const solved = count(raw.lastSolved);
    if (solved !== null) record.lastSolved = solved;
    if (typeof raw.lastPassed === "boolean") record.lastPassed = raw.lastPassed;
    return record;
}

export function toArcadeRecord(raw: unknown): ArcadeRecord | null {
    if (!isRecord(raw)) return null;
    const best = count(raw.best);
    const plays = count(raw.plays);
    if (best === null || plays === null || typeof raw.paid !== "boolean") return null;
    return { best, plays, paid: raw.paid };
}

/**
 * A document from the server, read leniently: a part that is missing or odd is left out, never an
 * error, so a Worker newer than this client cannot stop it from syncing the rest.
 */
export function sanitizeExtras(raw: unknown, app: ExtrasApp): Extras {
    const result = emptyExtras();
    if (!isRecord(raw)) return result;
    if (isRecord(raw.exams)) {
        for (const course of app.courses) {
            const record = toExamRecord(raw.exams[course]);
            if (record) result.exams[course] = record;
        }
    }
    if (isRecord(raw.certificates)) {
        const { kept, issued } = raw.certificates;
        if (Array.isArray(kept)) result.certificates.kept = app.courses.filter(course => kept.includes(course));
        if (isRecord(issued)) {
            for (const course of app.courses) {
                const date = text(issued[course]);
                if (date !== null) result.certificates.issued[course] = date;
            }
        }
    }
    if (isRecord(raw.shop) && Array.isArray(raw.shop.owned)) {
        const owned = raw.shop.owned;
        result.shop.owned = app.shopItems.filter(id => owned.includes(id));
    }
    if (isRecord(raw.arcade)) {
        for (const game of app.arcadeGames) {
            const record = toArcadeRecord(raw.arcade[game]);
            if (record) result.arcade[game] = record;
        }
    }
    return result;
}

// ── The sync engine ──────────────────────────────────────────────────────────

/** Where an app keeps its extras, and how the engine reads and grows them. */
export interface ExtrasSource {
    /** Everything this device has, in the shape above. */
    read(): Extras;
    /**
     * Take in what the account has. Called with the merge of this device and the account, so it only
     * ever adds: an app writes what its own stores lack and leaves the rest alone.
     */
    write(merged: Extras): void;
    /** Called on every local change, including the engine's own writes. Returns an unsubscribe. */
    subscribe(onChange: () => void): () => void;
}

export type ExtrasRequest = (method: "GET" | "POST", body?: unknown) => Promise<ApiResult<Record<string, unknown>>>;

export interface ExtrasSyncOptions {
    app: ExtrasApp;
    source: ExtrasSource;
    request: ExtrasRequest;
    /** Wait after a change before uploading, so a burst of changes becomes one request. */
    debounceMs?: number;
    /** Waits before each retry after a failure; the last one repeats. */
    backoffMs?: readonly number[];
}

export interface ExtrasSync {
    /** Starts listening for local changes. Returns the matching stop. */
    start(): () => void;
    /** Signing in runs a sync at once (this device and the account are merged); signing out stops them. */
    setSignedIn(signedIn: boolean): void;
    /** Merge this device and the account now, whether or not anything changed here. */
    syncNow(): Promise<void>;
}

export const EXTRAS_DEBOUNCE_MS = 1_500;
export const EXTRAS_BACKOFF_MS = [2_000, 8_000, 30_000, 120_000, 600_000] as const;

export function createExtrasSync(options: ExtrasSyncOptions): ExtrasSync {
    const { app, source, request } = options;
    const debounceMs = options.debounceMs ?? EXTRAS_DEBOUNCE_MS;
    const backoffMs = options.backoffMs ?? EXTRAS_BACKOFF_MS;

    let signedIn = false;
    let timer: ReturnType<typeof setTimeout> | null = null;
    let busy = false;
    let rerun = false;
    let failures = 0;
    /** The document both sides last agreed on, so an unchanged device sends nothing. */
    let lastAgreed: string | null = null;
    /** Bumped on every sign-in and sign-out, so a slow answer for a past session is dropped. */
    let generation = 0;

    const clearTimer = () => {
        if (timer) clearTimeout(timer);
        timer = null;
    };

    const schedule = (delay: number) => {
        if (!signedIn) return;
        clearTimer();
        timer = setTimeout(() => {
            timer = null;
            void sync(false);
        }, delay);
    };

    async function sync(force: boolean): Promise<void> {
        if (!signedIn) return;
        if (busy) {
            rerun = true;
            return;
        }
        const local = source.read();
        if (!force && lastAgreed !== null && serializeExtras(local, app) === lastAgreed) return;

        busy = true;
        const mine = generation;
        try {
            const result = await request("POST", local);
            if (mine !== generation) return;
            if (!result.ok) {
                // A 4xx other than a rate limit (a Worker that predates these routes, a body it
                // refuses) fails the same way again, so it waits for the next change or sign-in.
                if (result.retryable) {
                    failures += 1;
                    schedule(backoffMs[Math.min(failures - 1, backoffMs.length - 1)]!);
                }
                return;
            }
            failures = 0;
            const now = source.read();
            const merged = mergeExtras(now, sanitizeExtras(result, app), app);
            if (!sameExtras(merged, now, app)) source.write(merged);
            lastAgreed = serializeExtras(merged, app);
        } finally {
            busy = false;
            if (rerun) {
                rerun = false;
                if (signedIn) schedule(0);
            }
        }
    }

    return {
        start() {
            const onChange = () =>
                schedule(failures === 0 ? debounceMs : backoffMs[Math.min(failures - 1, backoffMs.length - 1)]!);
            const unsubscribe = source.subscribe(onChange);
            const onOnline = () => {
                failures = 0;
                void sync(false);
            };
            const onVisibility = () => {
                // Leaving the page is the last chance to save, so it does not wait for the debounce.
                if (document.visibilityState === "hidden") void sync(false);
            };
            if (typeof window !== "undefined") {
                window.addEventListener("online", onOnline);
                document.addEventListener("visibilitychange", onVisibility);
            }
            return () => {
                unsubscribe();
                clearTimer();
                if (typeof window !== "undefined") {
                    window.removeEventListener("online", onOnline);
                    document.removeEventListener("visibilitychange", onVisibility);
                }
            };
        },
        setSignedIn(next) {
            if (next === signedIn) return;
            signedIn = next;
            generation += 1;
            failures = 0;
            lastAgreed = null;
            clearTimer();
            if (next) void sync(true);
        },
        syncNow() {
            failures = 0;
            return sync(true);
        },
    };
}
