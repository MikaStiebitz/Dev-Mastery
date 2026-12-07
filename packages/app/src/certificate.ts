import type { CourseConfig, MasteryApp } from "./defineApp";
import { isCourseComplete, summarize, type AppProgress } from "./progress";

/**
 * A course certificate: every level of the course done and, when the app has an exam for the course,
 * that exam passed. The certificate's look and its share card stay in the app (`@mastery/ui/share`
 * draws the card); this decides whether there is one and what it says.
 */

export interface CourseCertificate {
    app: string;
    course: string;
    /** ISO time the certificate was earned: the last level, or the exam if that came later. */
    earnedAt: string;
    stars: number;
    maxStars: number;
    /** The exam result, when the course has an exam. */
    examPercent: number | null;
}

export function courseCertificate(
    app: MasteryApp,
    progress: AppProgress,
    course: CourseConfig,
): CourseCertificate | null {
    if (!isCourseComplete(app, progress, course)) return null;
    const exam = app.exams?.find(entry => entry.course === course.id);
    const result = progress.exams?.[course.id];
    if (exam && (!result || result.percent < exam.passPercent)) return null;

    let earnedAt = "";
    for (const entry of app.courseLevels(course)) {
        const at = progress.levels[entry.level.id]?.at ?? "";
        if (at > earnedAt) earnedAt = at;
    }
    if (result && result.at > earnedAt) earnedAt = result.at;
    const { stars, maxStars } = summarize(app, progress, course);
    return { app: app.id, course: course.id, earnedAt, stars, maxStars, examPercent: exam ? result!.percent : null };
}

export function certificates(app: MasteryApp, progress: AppProgress): readonly CourseCertificate[] {
    return app.courses
        .map(course => courseCertificate(app, progress, course))
        .filter((certificate): certificate is CourseCertificate => certificate !== null);
}
