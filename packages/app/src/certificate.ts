import type { CourseConfig, MasteryApp } from "./defineApp";
import { countedLevels, type AppProgress } from "./progress";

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
    const counted = countedLevels(app, progress, course);
    if (!counted) return null;
    const exam = app.exams?.find(entry => entry.course === course.id);
    const result = progress.exams?.[course.id];
    if (exam && (!result || result.percent < exam.passPercent)) return null;

    let earnedAt = "";
    let stars = 0;
    for (const entry of counted) {
        const record = progress.levels[entry.level.id]!;
        if (record.at > earnedAt) earnedAt = record.at;
        stars += record.stars;
    }
    if (result && result.at > earnedAt) earnedAt = result.at;
    const maxStars = counted.length * 3;
    return { app: app.id, course: course.id, earnedAt, stars, maxStars, examPercent: exam ? result!.percent : null };
}

export function certificates(app: MasteryApp, progress: AppProgress): readonly CourseCertificate[] {
    return app.courses
        .map(course => courseCertificate(app, progress, course))
        .filter((certificate): certificate is CourseCertificate => certificate !== null);
}

/**
 * The earned certificates as the account keeps them: which courses, and the day of each. That is what
 * the hub's /certificates lists and publishes. The name on a certificate is not part of it and stays
 * on the device.
 */
export function syncedCertificates(
    app: MasteryApp,
    progress: AppProgress,
): { kept: string[]; issued: Record<string, string> } {
    const earned = certificates(app, progress);
    return {
        kept: earned.map(certificate => certificate.course),
        issued: Object.fromEntries(earned.map(certificate => [certificate.course, certificate.earnedAt])),
    };
}

/**
 * The day a certificate was issued (`YYYY-MM-DD`) as its owner reads it. Persian readers get it in the
 * Persian calendar, which is what `Intl` writes for every other date of the apps; only the windows of the
 * seasonal events stay Gregorian, because they are named after Gregorian months.
 */
export function issuedDay(day: string, language: string): string {
    const date = new Date(`${day}T12:00:00Z`);
    const format = new Intl.DateTimeFormat(language, { dateStyle: "long", timeZone: "UTC" });
    if (Number.isNaN(date.getTime()) || format.resolvedOptions().calendar === "gregory") return day;
    return format.format(date);
}
