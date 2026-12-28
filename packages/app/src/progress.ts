import {
    isStars,
    pickStats,
    type LevelMap,
    type LevelRecord,
    type LevelStats,
    type Stars,
} from "@mastery/account/levels";

import { countedIds } from "./addedLevels";
import type { CourseConfig, MasteryApp, ResolvedLevel, Tier } from "./defineApp";

/**
 * An app's progress on this device, as pure functions over one plain object.
 *
 * The save format is SQL Mastery's (`apps/sql-mastery/src/lib/progress.ts`), on purpose: the hub reads
 * every app's save the same way, and the account sync merges exactly these records. New fields are
 * optional, so the version stays 1 and an older tab never drops a newer save.
 */

export type { LevelRecord, Stars };

export interface PlacementRecord {
    /** The tier the learner said they are at, or null when they skipped the question. */
    tier: Tier | null;
    at: string;
    /** The one-minute quiz's score, when the tier came from it. */
    quiz?: { correct: number; total: number };
}

export interface ExamRecord {
    /** The best result, 0 to 100. */
    percent: number;
    /** ISO time of that result. */
    at: string;
}

export interface AppProgress {
    version: 1;
    levels: LevelMap;
    /** Courses opened before the course they require was finished. */
    openedCourses?: readonly string[];
    /** The answer to the first-visit question; absent until it was answered or skipped. */
    placement?: PlacementRecord;
    /** Best exam result per course id. */
    exams?: Readonly<Record<string, ExamRecord>>;
}

export const EMPTY_PROGRESS: AppProgress = Object.freeze({ version: 1, levels: Object.freeze({}) });

/** Stars from mistakes, the rule Git and SQL share: none is three, up to two is two, more is one. */
export function starsFor(mistakes: number): Stars {
    if (mistakes <= 0) return 3;
    if (mistakes <= 2) return 2;
    return 1;
}

function isTime(value: unknown): value is string {
    return typeof value === "string" && !Number.isNaN(Date.parse(value));
}

function isTier(value: unknown): value is Tier {
    return value === "beginner" || value === "advanced" || value === "pro";
}

/** Reads a stored save, dropping whatever is malformed instead of failing on it. */
export function parseProgress(raw: string | null): AppProgress {
    if (!raw) return EMPTY_PROGRESS;
    let parsed: Record<string, unknown>;
    try {
        const value: unknown = JSON.parse(raw);
        if (!value || typeof value !== "object" || Array.isArray(value)) return EMPTY_PROGRESS;
        parsed = value as Record<string, unknown>;
    } catch {
        return EMPTY_PROGRESS;
    }
    if (parsed.version !== 1 || !parsed.levels || typeof parsed.levels !== "object") return EMPTY_PROGRESS;

    const levels: Record<string, LevelRecord> = {};
    for (const [id, record] of Object.entries(parsed.levels as Record<string, unknown>)) {
        if (!record || typeof record !== "object") continue;
        const { stars, at } = record as Partial<LevelRecord>;
        if (isStars(stars) && isTime(at)) levels[id] = { stars, at, ...pickStats(record) };
    }
    const progress: AppProgress = { version: 1, levels };

    const opened = Array.isArray(parsed.openedCourses)
        ? [...new Set(parsed.openedCourses.filter((id): id is string => typeof id === "string"))]
        : [];
    if (opened.length > 0) progress.openedCourses = opened;

    const placement = parsed.placement as Partial<PlacementRecord> | undefined;
    if (placement && typeof placement === "object" && isTime(placement.at)) {
        progress.placement = { tier: isTier(placement.tier) ? placement.tier : null, at: placement.at };
        const quiz = placement.quiz as Partial<{ correct: number; total: number }> | undefined;
        if (
            quiz &&
            Number.isInteger(quiz.correct) &&
            Number.isInteger(quiz.total) &&
            quiz.total! > 0 &&
            quiz.correct! >= 0 &&
            quiz.correct! <= quiz.total!
        ) {
            progress.placement.quiz = { correct: quiz.correct!, total: quiz.total! };
        }
    }

    if (parsed.exams && typeof parsed.exams === "object") {
        const exams: Record<string, ExamRecord> = {};
        for (const [course, record] of Object.entries(parsed.exams as Record<string, unknown>)) {
            const { percent, at } = (record ?? {}) as Partial<ExamRecord>;
            if (typeof percent === "number" && percent >= 0 && percent <= 100 && isTime(at)) {
                exams[course] = { percent, at };
            }
        }
        if (Object.keys(exams).length > 0) progress.exams = exams;
    }
    return progress;
}

/**
 * Records a completion. A replay only ever raises the stars; the first completion time stays, and so
 * do the statistics of the first completion.
 */
export function withCompletion(
    progress: AppProgress,
    levelId: string,
    stars: Stars,
    now: Date,
    stats?: LevelStats,
): AppProgress {
    const previous = progress.levels[levelId];
    if (previous && previous.stars >= stars) return progress;
    const record: LevelRecord = previous
        ? { stars, at: previous.at, ...pickStats(previous) }
        : { stars, at: now.toISOString(), ...pickStats(stats ?? {}) };
    return { ...progress, levels: { ...progress.levels, [levelId]: record } };
}

export function withCourseOpened(progress: AppProgress, courseId: string): AppProgress {
    if (progress.openedCourses?.includes(courseId)) return progress;
    return { ...progress, openedCourses: [...(progress.openedCourses ?? []), courseId] };
}

export function withPlacement(
    progress: AppProgress,
    tier: Tier | null,
    now: Date,
    quiz?: { correct: number; total: number },
): AppProgress {
    return { ...progress, placement: { tier, at: now.toISOString(), ...(quiz ? { quiz } : {}) } };
}

/** Keeps the better exam result. */
export function withExamResult(progress: AppProgress, courseId: string, percent: number, now: Date): AppProgress {
    const clamped = Math.max(0, Math.min(100, Math.round(percent)));
    const previous = progress.exams?.[courseId];
    if (previous && previous.percent >= clamped) return progress;
    return { ...progress, exams: { ...progress.exams, [courseId]: { percent: clamped, at: now.toISOString() } } };
}

/**
 * The levels a finished course rests on, or null while it is not finished. Levels added after the
 * learner had finished the course are left out (`addedLevels.ts`).
 */
export function countedLevels(
    app: MasteryApp,
    progress: AppProgress,
    course: CourseConfig,
): readonly ResolvedLevel[] | null {
    const all = app.courseLevels(course);
    const ids = countedIds(
        all.map(entry => entry.level.id),
        app.added,
        id => {
            const record = progress.levels[id];
            return record ? Date.parse(record.at) : undefined;
        },
    );
    return ids && all.filter(entry => ids.includes(entry.level.id));
}

export function isCourseComplete(app: MasteryApp, progress: AppProgress, course: CourseConfig): boolean {
    return countedLevels(app, progress, course) !== null;
}

/**
 * A course is open when it requires nothing, when the course it requires is complete, when the
 * learner opened it early, or when one of its levels is already done (progress never ends up behind
 * a lock).
 */
export function isCourseUnlocked(app: MasteryApp, progress: AppProgress, course: CourseConfig): boolean {
    const required = app.requiredCourse(course);
    if (!required) return true;
    if (progress.openedCourses?.includes(course.id)) return true;
    if (isCourseComplete(app, progress, required)) return true;
    return app.courseLevels(course).some(entry => progress.levels[entry.level.id]);
}

/** Done already, or in an open course and either its first level or the one after a done level. */
export function isLevelUnlocked(app: MasteryApp, progress: AppProgress, levelId: string): boolean {
    const entry = app.findLevel(levelId);
    if (!entry) return false;
    if (progress.levels[levelId]) return true;
    if (!isCourseUnlocked(app, progress, entry.course)) return false;
    return !entry.previous || Boolean(progress.levels[entry.previous.id]);
}

export function nextOpenLevel(app: MasteryApp, progress: AppProgress, course: CourseConfig): ResolvedLevel | undefined {
    return app.courseLevels(course).find(entry => !progress.levels[entry.level.id]);
}

/**
 * The course to continue: the first open course with a level left, preferring the tier the placement
 * picked, else the first course.
 */
export function currentCourse(app: MasteryApp, progress: AppProgress): CourseConfig {
    const open = app.courses.filter(
        course => isCourseUnlocked(app, progress, course) && nextOpenLevel(app, progress, course),
    );
    const placed = progress.placement?.tier;
    const preferred = placed ? open.find(course => course.tier === placed) : undefined;
    // Courses with progress come before untouched ones, so a learner is not sent back to the start.
    const started = open.find(course => app.courseLevels(course).some(entry => progress.levels[entry.level.id]));
    return preferred ?? started ?? open[0] ?? app.courses[0]!;
}

/** The level to continue at: the current course's next open level, or null when everything is done. */
export function continueLevel(app: MasteryApp, progress: AppProgress): ResolvedLevel | null {
    return nextOpenLevel(app, progress, currentCourse(app, progress)) ?? null;
}

export interface ProgressSummary {
    done: number;
    total: number;
    stars: number;
    maxStars: number;
    xp: number;
    /** 0 to 100, rounded down, so "100" means truly everything. */
    percent: number;
}

/** Totals for one course, or for the whole app when no course is given. */
export function summarize(app: MasteryApp, progress: AppProgress, course?: CourseConfig): ProgressSummary {
    const levels = course ? app.courseLevels(course) : app.levels;
    let done = 0;
    let stars = 0;
    for (const entry of levels) {
        const record = progress.levels[entry.level.id];
        if (!record) continue;
        done += 1;
        stars += record.stars;
    }
    const total = levels.length;
    return {
        done,
        total,
        stars,
        maxStars: total * 3,
        xp: done * app.xpPerLevel,
        percent: total === 0 ? 0 : Math.floor((done / total) * 100),
    };
}

/** Whether the learner is new here: nothing done, nothing opened, no placement answer. */
export function isFresh(progress: AppProgress): boolean {
    return Object.keys(progress.levels).length === 0 && !progress.openedCourses?.length && !progress.placement;
}
