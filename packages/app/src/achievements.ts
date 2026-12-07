import type { AchievementConfig, AchievementContext, AchievementRule, MasteryApp } from "./defineApp";
import { isCourseComplete, type AppProgress } from "./progress";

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
        .filter(course => app.courseLevels(course).every(entry => progress.levels[entry.level.id]?.stars === 3))
        .map(course => course.id);
    const passedExams = (app.exams ?? [])
        .filter(exam => (progress.exams?.[exam.course]?.percent ?? -1) >= exam.passPercent)
        .map(exam => exam.course);
    return { levels, stars, completedCourses, perfectCourses, passedExams };
}

export function ruleMet(app: MasteryApp, rule: AchievementRule, context: AchievementContext): boolean {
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
            return context.completedCourses.length === app.courses.length;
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
        earned: ruleMet(app, achievement.rule, context),
    }));
}

/** Ids earned now and not before: what to celebrate after a completion. */
export function newlyEarned(app: MasteryApp, before: AppProgress, after: AppProgress): readonly string[] {
    const was = new Set(achievementStates(app, before).filter(s => s.earned).map(s => s.achievement.id));
    return achievementStates(app, after)
        .filter(state => state.earned && !was.has(state.achievement.id))
        .map(state => state.achievement.id);
}
