import type { AchievementConfig, AchievementContext, AchievementRule, MasteryApp } from "./defineApp";
import { countedLevels, isCourseComplete, type AppProgress } from "./progress";

/**
 * Achievements from the config's rules. Earned is derived from progress every time, never stored:
 * nothing can drift, and a reset or an account merge needs no second bookkeeping.
 */

export function achievementContext(app: MasteryApp, progress: AppProgress): AchievementContext {
    let levels = 0;
    let stars = 0;
    for (const entry of app.levels) {
        const record = progress.levels[entry.level.id];
        if (!record) continue;
        levels += 1;
        stars += record.stars;
    }
    const completedCourses = app.courses.filter(course => isCourseComplete(app, progress, course)).map(c => c.id);
    const perfectCourses = app.courses
        .filter(course =>
            countedLevels(app, progress, course)?.every(entry => progress.levels[entry.level.id]!.stars === 3),
        )
        .map(course => course.id);
    const passedExams = (app.exams ?? [])
        .filter(exam => (progress.exams?.[exam.course]?.percent ?? -1) >= exam.passPercent)
        .map(exam => exam.course);
    return { levels, stars, completedCourses, perfectCourses, passedExams };
}

/**
 * Every course is finished, or was when a course that did not exist yet arrived: a badge for finishing
 * everything stays with whoever had finished everything.
 */
function finishedEverything(app: MasteryApp, progress: AppProgress, context: AchievementContext): boolean {
    if (context.completedCourses.length === app.courses.length) return true;
    const isNew = (ids: readonly string[]) => ids.every(id => app.added.has(id));
    let arrived = "";
    let older = 0;
    for (const course of app.courses) {
        const ids = app.courseLevels(course).map(entry => entry.level.id);
        if (context.completedCourses.includes(course.id)) continue;
        if (!isNew(ids)) return false;
        for (const id of ids) {
            const day = app.added.get(id)!;
            if (!arrived || day < arrived) arrived = day;
        }
    }
    for (const course of app.courses) {
        if (isNew(app.courseLevels(course).map(entry => entry.level.id))) continue;
        older += 1;
        const counted = countedLevels(app, progress, course)!;
        if (counted.some(entry => Date.parse(progress.levels[entry.level.id]!.at) >= Date.parse(arrived))) return false;
    }
    return older > 0;
}

export function ruleMet(
    app: MasteryApp,
    rule: AchievementRule,
    context: AchievementContext,
    progress: AppProgress,
): boolean {
    switch (rule.kind) {
        case "levels":
            return context.levels >= rule.count;
        case "stars":
            return context.stars >= rule.count;
        case "course":
            return context.completedCourses.includes(rule.course);
        case "perfect-course":
            return context.perfectCourses.includes(rule.course);
        case "all-courses":
            return finishedEverything(app, progress, context);
        case "exam":
            return context.passedExams.includes(rule.course);
        case "custom":
            return rule.test(context);
    }
}

export interface AchievementState {
    achievement: AchievementConfig;
    earned: boolean;
}

export function achievementStates(app: MasteryApp, progress: AppProgress): readonly AchievementState[] {
    const context = achievementContext(app, progress);
    return (app.achievements ?? []).map(achievement => ({
        achievement,
        earned: ruleMet(app, achievement.rule, context, progress),
    }));
}

/** Ids earned now and not before: what to celebrate after a completion. */
export function newlyEarned(app: MasteryApp, before: AppProgress, after: AppProgress): readonly string[] {
    const was = new Set(
        achievementStates(app, before)
            .filter(s => s.earned)
            .map(s => s.achievement.id),
    );
    return achievementStates(app, after)
        .filter(state => state.earned && !was.has(state.achievement.id))
        .map(state => state.achievement.id);
}
