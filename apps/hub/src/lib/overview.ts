import { addedSince, countedIds } from "@mastery/app/addedLevels";

import { CATALOG } from "./catalog.generated";
import type { Tier } from "./catalog.build";

/**
 * The visitor's whole learning record as numbers the progress views can draw: per app, per tier and
 * per course, which of the catalog's levels are done, the stars, the exams and certificates, when it
 * was last played and on which days something was cleared.
 *
 * Pure: it takes the saves already parsed (this device's localStorage and, when signed in, the
 * account's copy) and a clock, and returns a plain object. Nothing here writes anywhere. The save
 * formats are the apps' (`@mastery/app/hubProgress` documents them); the list of levels that exist
 * is the catalog (`catalog.generated.ts`, from the Worker's catalogs), so the totals are what is
 * actually there to clear, never "levels played so far".
 */

export type { Tier };
export const TIERS: readonly Tier[] = ["beginner", "advanced", "pro"];

/** The score an exam needs to count as passed in every framework app (`passPercent` in their configs). */
export const EXAM_PASS_PERCENT = 70;

/** SQL Mastery keeps its earned certificates (course ids) beside its level save; Git keeps exams inside its save. */
export const SQL_CERTIFICATES_KEY = "sql-mastery-certificate-kept";

/** App id to its save as parsed JSON (or null). Git's is `completedLevels`-shaped, the rest `levels`-shaped. */
export type ParsedSaves = Readonly<Record<string, unknown>>;

export interface Extras {
    /** SQL Mastery's earned certificates, as course ids. */
    sqlCertificates: readonly string[];
}

export const NO_EXTRAS: Extras = { sqlCertificates: [] };

// ── Normalised saves ─────────────────────────────────────────────────────────

interface Cleared {
    /** 0 when the app has no stars (Git). */
    stars: number;
    /** ms since the epoch of the first completion, 0 when unknown. */
    at: number;
}

interface ExamResult {
    /** 0 to 100, or null when only "passed" is known (SQL's certificate list). */
    percent: number | null;
    passed: boolean;
    at: number;
}

interface NormalizedSave {
    cleared: Map<string, Cleared>;
    exams: Map<string, ExamResult>;
    coins: number;
    /** Git only: when the save last changed. */
    savedAt: number;
}

function isObject(value: unknown): value is Record<string, unknown> {
    return typeof value === "object" && value !== null && !Array.isArray(value);
}

function time(value: unknown): number {
    if (typeof value !== "string") return 0;
    const ms = Date.parse(value);
    return Number.isFinite(ms) ? ms : 0;
}

function emptySave(): NormalizedSave {
    return { cleared: new Map(), exams: new Map(), coins: 0, savedAt: 0 };
}

function normalizeGit(save: Record<string, unknown>): NormalizedSave {
    const result = emptySave();
    if (isObject(save.completedLevels)) {
        for (const [stage, list] of Object.entries(save.completedLevels)) {
            if (!Array.isArray(list)) continue;
            for (const number of list) {
                // The game's stage keys are capitalised ("TeamWork"); the catalog's are lowercase.
                if (typeof number === "number")
                    result.cleared.set(`${stage.toLowerCase()}/${number}`, { stars: 0, at: 0 });
            }
        }
    }
    if (typeof save.coins === "number" && Number.isFinite(save.coins))
        result.coins = Math.max(0, Math.floor(save.coins));
    result.savedAt = time(save.lastSavedAt);
    if (isObject(save.examResults)) {
        for (const [course, record] of Object.entries(save.examResults)) {
            if (!isObject(record)) continue;
            const solved = typeof record.bestSolved === "number" ? record.bestSolved : 0;
            const total = typeof record.total === "number" ? record.total : 0;
            result.exams.set(course, {
                percent: total > 0 ? Math.min(100, Math.round((solved / total) * 100)) : null,
                passed: record.passed === true,
                at: time(record.passedAt),
            });
        }
    }
    return result;
}

function normalizeLevels(save: Record<string, unknown>): NormalizedSave {
    const result = emptySave();
    if (isObject(save.levels)) {
        for (const [id, record] of Object.entries(save.levels)) {
            if (!isObject(record)) continue;
            const stars =
                typeof record.stars === "number" && record.stars >= 1 && record.stars <= 3
                    ? Math.floor(record.stars)
                    : 1;
            result.cleared.set(id, { stars, at: time(record.at) });
        }
    }
    if (isObject(save.exams)) {
        for (const [course, record] of Object.entries(save.exams)) {
            if (!isObject(record) || typeof record.percent !== "number") continue;
            const percent = Math.max(0, Math.min(100, Math.round(record.percent)));
            result.exams.set(course, { percent, passed: percent >= EXAM_PASS_PERCENT, at: time(record.at) });
        }
    }
    return result;
}

function normalize(app: string, save: unknown): NormalizedSave | null {
    if (!isObject(save)) return null;
    return app === "git" ? normalizeGit(save) : normalizeLevels(save);
}

/** Two copies of one app's save combined: nothing either side earned is lost (the Worker merges the same way). */
function merge(a: NormalizedSave | null, b: NormalizedSave | null): NormalizedSave | null {
    if (!a || !b) return a ?? b;
    const cleared = new Map(a.cleared);
    for (const [id, next] of b.cleared) {
        const have = cleared.get(id);
        if (!have) cleared.set(id, next);
        else cleared.set(id, { stars: Math.max(have.stars, next.stars), at: earliest(have.at, next.at) });
    }
    const exams = new Map(a.exams);
    for (const [course, next] of b.exams) {
        const have = exams.get(course);
        if (!have) exams.set(course, next);
        else {
            exams.set(course, {
                percent:
                    Math.max(have.percent ?? -1, next.percent ?? -1) < 0
                        ? null
                        : Math.max(have.percent ?? 0, next.percent ?? 0),
                passed: have.passed || next.passed,
                at: Math.max(have.at, next.at),
            });
        }
    }
    return { cleared, exams, coins: Math.max(a.coins, b.coins), savedAt: Math.max(a.savedAt, b.savedAt) };
}

/** The earlier of two times, where 0 means "unknown" and loses. */
function earliest(a: number, b: number): number {
    if (a === 0) return b;
    if (b === 0) return a;
    return Math.min(a, b);
}

// ── The overview ─────────────────────────────────────────────────────────────

export interface CourseOverview {
    id: string;
    tier: Tier;
    done: number;
    total: number;
    stars: number;
    /** One entry per level in teaching order: cleared or not. */
    cells: readonly boolean[];
    /** Null when the course has no exam. */
    exam: { percent: number | null; passed: boolean } | null;
    /** Every level cleared and the exam passed. */
    certificate: boolean;
}

export interface TierOverview {
    tier: Tier;
    done: number;
    total: number;
    percent: number;
    /** Certificates earned and available in this tier (Frontend's advanced tier has two courses with an exam). */
    certificates: number;
    certificatesTotal: number;
    /** The best exam result among its courses, when known. */
    examPercent: number | null;
    examsPassed: number;
}

export interface AppOverview {
    id: string;
    done: number;
    total: number;
    percent: number;
    stars: number;
    coins: number;
    tiers: readonly TierOverview[];
    courses: readonly CourseOverview[];
    certificates: number;
    certificatesTotal: number;
    examsPassed: number;
    /** When it was last played (a level cleared, or Git's save), ms, or 0 when never or unknown. */
    lastAt: number;
    started: boolean;
    /** Where the numbers came from: this device, the account, or both. */
    source: "device" | "account" | "both" | null;
}

export interface Streak {
    /** Days in a row up to today, or up to yesterday while today is still open. */
    current: number;
    best: number;
}

export interface Overview {
    apps: readonly AppOverview[];
    done: number;
    total: number;
    percent: number;
    stars: number;
    coins: number;
    certificates: number;
    certificatesTotal: number;
    appsStarted: number;
    /** Levels first cleared per local day ("2026-12-08"). Git only knows its last save, which counts as one. */
    activity: Readonly<Record<string, number>>;
    streak: Streak;
    lastApp: string | null;
    lastAt: number;
    /** The clock the numbers were measured at (0 before the device was read). */
    now: number;
}

/** 0 to 100, rounded down so that "100" means everything. */
function percentOf(done: number, total: number): number {
    return total === 0 ? 0 : Math.floor((done / total) * 100);
}

export function dayKey(ms: number): string {
    const date = new Date(ms);
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");
    return `${date.getFullYear()}-${month}-${day}`;
}

function shiftDay(key: string, days: number): string {
    const [year, month, day] = key.split("-").map(Number) as [number, number, number];
    return dayKey(new Date(year, month - 1, day + days, 12).getTime());
}

export function streakOf(activity: Readonly<Record<string, number>>, now: number): Streak {
    const days = Object.keys(activity)
        .filter(key => (activity[key] ?? 0) > 0)
        .sort();
    let best = 0;
    let run = 0;
    let previous = "";
    for (const day of days) {
        run = previous && shiftDay(previous, 1) === day ? run + 1 : 1;
        best = Math.max(best, run);
        previous = day;
    }
    // Today may still be open: a streak survives until the day after its last day is over.
    const today = dayKey(now);
    let cursor = activity[today] ? today : shiftDay(today, -1);
    let current = 0;
    while (activity[cursor]) {
        current += 1;
        cursor = shiftDay(cursor, -1);
    }
    return { current, best };
}

function overviewOfApp(id: string, save: NormalizedSave | null, extras: Extras): AppOverview {
    const app = CATALOG[id];
    const cleared = save?.cleared ?? new Map<string, Cleared>();
    const exams = new Map(save?.exams ?? []);
    if (id === "sql") {
        for (const course of extras.sqlCertificates) {
            if (!exams.has(course)) exams.set(course, { percent: null, passed: true, at: 0 });
        }
    }

    const courses: CourseOverview[] = (app?.courses ?? []).map(course => {
        const cells = course.levels.map(level => cleared.has(level));
        const done = cells.filter(Boolean).length;
        let stars = 0;
        for (const level of course.levels) stars += cleared.get(level)?.stars ?? 0;
        const result = exams.get(course.id);
        const exam = course.exam ? { percent: result?.percent ?? null, passed: result?.passed === true } : null;
        return {
            id: course.id,
            tier: course.tier,
            done,
            total: course.levels.length,
            stars,
            cells,
            exam,
            // Levels added after a course was finished do not take its certificate away.
            certificate:
                countedIds(course.levels, addedSince(id), level => cleared.get(level)?.at) !== null &&
                exam?.passed === true,
        };
    });

    const tiers: TierOverview[] = TIERS.flatMap(tier => {
        const inTier = courses.filter(course => course.tier === tier);
        if (inTier.length === 0) return [];
        const done = inTier.reduce((sum, course) => sum + course.done, 0);
        const total = inTier.reduce((sum, course) => sum + course.total, 0);
        const withExam = inTier.filter(course => course.exam);
        const percents = withExam.flatMap(course =>
            course.exam?.percent === null || !course.exam ? [] : [course.exam.percent],
        );
        return [
            {
                tier,
                done,
                total,
                percent: percentOf(done, total),
                certificates: withExam.filter(course => course.certificate).length,
                certificatesTotal: withExam.length,
                examPercent: percents.length > 0 ? Math.max(...percents) : null,
                examsPassed: withExam.filter(course => course.exam?.passed).length,
            },
        ];
    });

    const done = courses.reduce((sum, course) => sum + course.done, 0);
    const total = courses.reduce((sum, course) => sum + course.total, 0);
    let lastAt = 0;
    for (const course of app?.courses ?? []) {
        for (const level of course.levels) lastAt = Math.max(lastAt, cleared.get(level)?.at ?? 0);
    }
    if (id === "git" && done > 0) lastAt = Math.max(lastAt, save?.savedAt ?? 0);

    return {
        id,
        done,
        total,
        percent: percentOf(done, total),
        stars: courses.reduce((sum, course) => sum + course.stars, 0),
        coins: save?.coins ?? 0,
        tiers,
        courses,
        certificates: courses.filter(course => course.certificate).length,
        certificatesTotal: courses.filter(course => course.exam).length,
        examsPassed: courses.filter(course => course.exam?.passed).length,
        lastAt,
        started: done > 0,
        source: null,
    };
}

export interface OverviewInput {
    /** This device's saves, parsed. */
    device: ParsedSaves;
    /** The account's copy of each save, when signed in. */
    account?: ParsedSaves | null;
    extras?: Extras;
    /** ms since the epoch; the streak and "today" are measured from it. */
    now: number;
    /** Which apps to list, in order (the registry's live apps). Defaults to the catalog's. */
    appIds?: readonly string[];
}

export function buildOverview(input: OverviewInput): Overview {
    const extras = input.extras ?? NO_EXTRAS;
    const ids = input.appIds ?? Object.keys(CATALOG);
    const activity: Record<string, number> = {};
    let lastApp: string | null = null;
    let lastAt = 0;

    const apps = ids.map(id => {
        const device = normalize(id, input.device[id]);
        const account = normalize(id, input.account?.[id]);
        const save = merge(device, account);
        const overview = overviewOfApp(id, save, extras);
        const fromDevice = (device?.cleared.size ?? 0) > 0;
        const fromAccount = (account?.cleared.size ?? 0) > 0;
        overview.source = fromDevice && fromAccount ? "both" : fromDevice ? "device" : fromAccount ? "account" : null;

        if (save) {
            const known = new Set((CATALOG[id]?.courses ?? []).flatMap(course => course.levels));
            for (const [level, record] of save.cleared) {
                if (!known.has(level) || record.at === 0) continue;
                const key = dayKey(record.at);
                activity[key] = (activity[key] ?? 0) + 1;
            }
            if (id === "git" && overview.started && save.savedAt > 0) {
                const key = dayKey(save.savedAt);
                activity[key] = Math.max(activity[key] ?? 0, 1);
            }
        }
        if (overview.lastAt > lastAt) {
            lastAt = overview.lastAt;
            lastApp = id;
        }
        return overview;
    });

    const done = apps.reduce((sum, app) => sum + app.done, 0);
    const total = apps.reduce((sum, app) => sum + app.total, 0);
    return {
        apps,
        done,
        total,
        percent: percentOf(done, total),
        stars: apps.reduce((sum, app) => sum + app.stars, 0),
        coins: apps.reduce((sum, app) => sum + app.coins, 0),
        certificates: apps.reduce((sum, app) => sum + app.certificates, 0),
        certificatesTotal: apps.reduce((sum, app) => sum + app.certificatesTotal, 0),
        appsStarted: apps.filter(app => app.started).length,
        activity,
        streak: streakOf(activity, input.now),
        lastApp,
        lastAt,
        now: input.now,
    };
}

/** Reads this device's saves for the apps that have a save location, tolerating anything malformed. */
export function readDeviceSaves(
    storage: Pick<Storage, "getItem"> | null,
    locations: Readonly<Record<string, string>>,
): ParsedSaves {
    const saves: Record<string, unknown> = {};
    if (!storage) return saves;
    for (const [app, key] of Object.entries(locations)) {
        try {
            const raw = storage.getItem(key);
            saves[app] = raw ? (JSON.parse(raw) as unknown) : null;
        } catch {
            saves[app] = null;
        }
    }
    return saves;
}

export function readExtras(storage: Pick<Storage, "getItem"> | null): Extras {
    if (!storage) return NO_EXTRAS;
    try {
        const parsed: unknown = JSON.parse(storage.getItem(SQL_CERTIFICATES_KEY) ?? "[]");
        return {
            sqlCertificates: Array.isArray(parsed) ? parsed.filter((id): id is string => typeof id === "string") : [],
        };
    } catch {
        return NO_EXTRAS;
    }
}
