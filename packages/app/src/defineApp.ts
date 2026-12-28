import { isLevelId } from "@mastery/account/levels";

import { addedSince } from "./addedLevels";
import { quizBankProblems, type QuizQuestion } from "./quiz";
import type { AppIconName, Localized } from "./registry";

/**
 * `defineApp`: one typed object that describes a Mastery app, and the helpers derived from it.
 *
 * Everything the platform does the same way in every app reads this config: the courses in their
 * three tiers, the placement question on a first visit, progress and its account sync, achievements
 * and certificates. What stays in the app is what makes it that app: the engine that checks a Git
 * command or an SQL query, or the lesson and quiz screens of a content app.
 *
 * A config mistake (a duplicate level id, a course that requires one that does not exist) throws
 * when the module loads, so it fails the first test or build instead of a learner's session.
 */

export type Tier = "beginner" | "advanced" | "pro";
export const TIERS: readonly Tier[] = ["beginner", "advanced", "pro"];

/**
 * What a level is. Engine apps (Git, SQL, Terminal) are made of `challenge`s that their engine
 * checks; a content app (Agentic) mixes `lesson`s, done once read, and `quiz`zes. Progress treats them
 * all alike: done, with one to three stars.
 */
export type LevelKind = "challenge" | "lesson" | "quiz";

export interface LevelConfig {
    /** A lowercase slug, unique in the app, never renamed: saves, accounts and classes key on it. */
    id: string;
    title: Localized;
    kind?: LevelKind;
}

export interface CourseConfig {
    /** A lowercase slug, unique in the app, never renamed. */
    id: string;
    tier: Tier;
    title: Localized;
    description?: Localized;
    /**
     * The course to finish first. Left out, it is the course before this one in the list; `null`
     * means none. A learner can always open a course early (the placement does it for them).
     */
    requires?: string | null;
    levels: readonly LevelConfig[];
}

export interface PlacementAnswer {
    label: Localized;
    /** The tier this answer points to. */
    tier: Tier;
}

export interface PlacementQuestion {
    id: string;
    prompt: Localized;
    answers: readonly PlacementAnswer[];
}

/** Built-in achievement rules. `custom` is for anything app-specific, tested against the same summary. */
export type AchievementRule =
    | { kind: "levels"; count: number }
    | { kind: "stars"; count: number }
    | { kind: "course"; course: string }
    | { kind: "perfect-course"; course: string }
    | { kind: "all-courses" }
    | { kind: "exam"; course: string }
    | { kind: "custom"; test: (context: AchievementContext) => boolean };

export interface AchievementContext {
    levels: number;
    stars: number;
    completedCourses: readonly string[];
    perfectCourses: readonly string[];
    passedExams: readonly string[];
}

export interface AchievementConfig {
    id: string;
    title: Localized;
    description: Localized;
    rule: AchievementRule;
}

export interface ExamConfig {
    /** The course this exam certifies. */
    course: string;
    /** The share of points needed to pass, 0 to 100. */
    passPercent: number;
}

/**
 * One course's share of Dev Mastery Pro: its levels from `freeLevels` on need Pro (the first ones
 * stay free to try), and so does its exam. Git and SQL Mastery have none.
 */
export interface ProRule {
    course: string;
    /** How many of the course's first levels stay free. 0 locks the whole course. */
    freeLevels: number;
}

export interface AppConfig {
    /** The app's id in the registry (`registry.ts`), the hub path and localStorage keys. */
    id: string;
    name: string;
    /** Its id on the account Worker, `/v1/apps/:app/*`. Defaults to `id`; `null` turns account sync off. */
    accountApp?: string | null;
    brand: { icon: AppIconName; palette: string };
    courses: readonly CourseConfig[];
    /**
     * The first-visit question that picks a starting course. Without it, everyone starts at the first
     * course. `quiz` is the bank of the optional one-minute test (`quiz.ts`) offered next to it.
     */
    placement?: { questions: readonly PlacementQuestion[]; quiz?: readonly QuizQuestion[] };
    achievements?: readonly AchievementConfig[];
    exams?: readonly ExamConfig[];
    /** Points per completed level, for the XP readout. Git and SQL use 10. */
    xpPerLevel?: number;
    /** Which courses are (partly) Dev Mastery Pro. Left out, everything is free. */
    pro?: readonly ProRule[];
    /** Level id to the day it was added after release (`addedLevels.ts`). Set only by tests. */
    added?: ReadonlyMap<string, string>;
}

export interface ResolvedLevel {
    level: LevelConfig;
    course: CourseConfig;
    /** Position in the course, from 0. */
    index: number;
    /** The level before it in the same course. */
    previous: LevelConfig | undefined;
}

export interface StorageKeys {
    progress: string;
    outbox: string;
    language: string;
    languageExplicit: string;
}

export interface MasteryApp extends Readonly<AppConfig> {
    readonly added: ReadonlyMap<string, string>;
    readonly accountApp: string | null;
    readonly xpPerLevel: number;
    readonly storageKeys: StorageKeys;
    /** Every level of every course, in teaching order. */
    readonly levels: readonly ResolvedLevel[];
    findCourse(id: string): CourseConfig | undefined;
    findLevel(id: string): ResolvedLevel | undefined;
    courseLevels(course: CourseConfig): readonly ResolvedLevel[];
    /** The course a course requires, after defaults: the one before it unless it says otherwise. */
    requiredCourse(course: CourseConfig): CourseConfig | undefined;
    coursesOfTier(tier: Tier): readonly CourseConfig[];
    /** Does this level need Dev Mastery Pro? */
    isProLevel(levelId: string): boolean;
    /** How many levels of this course stay free, or null when the course has no Pro part. */
    proFreeLevels(courseId: string): number | null;
    /** Does this course's exam need Pro? (Its course has a Pro part.) */
    isProExam(courseId: string): boolean;
}

const SLUG = /^[a-z][a-z0-9-]{0,31}$/;

function fail(app: string, message: string): never {
    throw new Error(`defineApp(${app}): ${message}`);
}

export function defineApp(config: AppConfig): MasteryApp {
    const { id } = config;
    if (!SLUG.test(id)) fail(id, `the id must be a lowercase slug, got "${id}"`);
    if (config.courses.length === 0) fail(id, "an app needs at least one course");

    const courseById = new Map<string, CourseConfig>();
    for (const course of config.courses) {
        if (!SLUG.test(course.id)) fail(id, `course id "${course.id}" is not a lowercase slug`);
        if (courseById.has(course.id)) fail(id, `course id "${course.id}" is used twice`);
        if (!TIERS.includes(course.tier)) fail(id, `course "${course.id}" has an unknown tier "${course.tier}"`);
        if (course.levels.length === 0) fail(id, `course "${course.id}" has no levels`);
        courseById.set(course.id, course);
    }

    const requiredById = new Map<string, CourseConfig | undefined>();
    config.courses.forEach((course, index) => {
        if (course.requires === null) return requiredById.set(course.id, undefined);
        if (course.requires === undefined) return requiredById.set(course.id, config.courses[index - 1]);
        const required = courseById.get(course.requires);
        if (!required) fail(id, `course "${course.id}" requires an unknown course "${course.requires}"`);
        if (required.id === course.id) fail(id, `course "${course.id}" requires itself`);
        requiredById.set(course.id, required);
    });

    const levels: ResolvedLevel[] = [];
    const levelById = new Map<string, ResolvedLevel>();
    const byCourse = new Map<string, ResolvedLevel[]>();
    for (const course of config.courses) {
        const list: ResolvedLevel[] = [];
        course.levels.forEach((level, index) => {
            // The Worker's rule (worker/src/apps.ts): a level id of another shape could never sync.
            if (!isLevelId(level.id)) fail(id, `level id "${level.id}" is not a lowercase slug of up to 64 characters`);
            if (levelById.has(level.id)) fail(id, `level id "${level.id}" is used twice`);
            const resolved: ResolvedLevel = { level, course, index, previous: course.levels[index - 1] };
            levelById.set(level.id, resolved);
            list.push(resolved);
            levels.push(resolved);
        });
        byCourse.set(course.id, list);
    }

    const achievementIds = new Set<string>();
    for (const achievement of config.achievements ?? []) {
        if (achievementIds.has(achievement.id)) fail(id, `achievement id "${achievement.id}" is used twice`);
        achievementIds.add(achievement.id);
        const rule = achievement.rule;
        if ("course" in rule && !courseById.has(rule.course)) {
            fail(id, `achievement "${achievement.id}" names an unknown course "${rule.course}"`);
        }
    }
    for (const exam of config.exams ?? []) {
        if (!courseById.has(exam.course)) fail(id, `an exam names an unknown course "${exam.course}"`);
        if (!(exam.passPercent > 0 && exam.passPercent <= 100))
            fail(id, `exam "${exam.course}" needs passPercent in 1..100`);
    }
    for (const question of config.placement?.questions ?? []) {
        if (question.answers.length < 2) fail(id, `placement question "${question.id}" needs at least two answers`);
    }

    for (const problem of quizBankProblems(config.placement?.quiz ?? [], courseId => courseById.get(courseId)?.tier)) {
        fail(id, problem);
    }

    const proByCourse = new Map<string, number>();
    for (const rule of config.pro ?? []) {
        if (!courseById.has(rule.course)) fail(id, `a Pro rule names an unknown course "${rule.course}"`);
        if (proByCourse.has(rule.course)) fail(id, `course "${rule.course}" has two Pro rules`);
        if (!Number.isInteger(rule.freeLevels) || rule.freeLevels < 0)
            fail(id, `the Pro rule of "${rule.course}" needs freeLevels as a whole number from 0`);
        if (rule.freeLevels >= (courseById.get(rule.course)?.levels.length ?? 0))
            fail(id, `the Pro rule of "${rule.course}" leaves every level free`);
        proByCourse.set(rule.course, rule.freeLevels);
    }

    const accountApp = config.accountApp === undefined ? id : config.accountApp;
    if (accountApp === "git") fail(id, `"git" is Git Mastery's ledger and cannot be another app's account id`);

    return Object.freeze({
        ...config,
        accountApp,
        added: config.added ?? addedSince(id),
        xpPerLevel: config.xpPerLevel ?? 10,
        storageKeys: Object.freeze({
            progress: `${id}-mastery-progress`,
            outbox: `${id}-mastery-outbox`,
            language: `${id}-mastery-language`,
            languageExplicit: `${id}-mastery-language-explicit`,
        }),
        levels,
        findCourse: (courseId: string) => courseById.get(courseId),
        findLevel: (levelId: string) => levelById.get(levelId),
        courseLevels: (course: CourseConfig) => byCourse.get(course.id) ?? [],
        requiredCourse: (course: CourseConfig) => requiredById.get(course.id),
        coursesOfTier: (tier: Tier) => config.courses.filter(course => course.tier === tier),
        isProLevel: (levelId: string) => {
            const found = levelById.get(levelId);
            if (!found) return false;
            const free = proByCourse.get(found.course.id);
            return free !== undefined && found.index >= free;
        },
        proFreeLevels: (courseId: string) => proByCourse.get(courseId) ?? null,
        isProExam: (courseId: string) => proByCourse.has(courseId),
    });
}
