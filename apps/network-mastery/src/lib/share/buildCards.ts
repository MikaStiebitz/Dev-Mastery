import type { AppProgress } from "@mastery/app/progress";
import { courseCertificate } from "@mastery/app/certificate";
import { isCourseComplete, summarize } from "@mastery/app/progress";

import { networkApp } from "~/app.config";
import { COURSES, type Localized } from "~/content";

import type { CertificateShareCard, ProgressShareCard } from "./kinds";

type Pick = (text: Localized) => string;

export function buildProgressCard(progress: AppProgress, pick: Pick): ProgressShareCard {
    const totals = summarize(networkApp, progress);
    const stations = COURSES.map(course => {
        const entry = summarize(networkApp, progress, networkApp.findCourse(course.id)!);
        return { name: pick(course.title), done: entry.done, total: entry.total };
    });
    return {
        kind: "progress",
        levelsDone: totals.done,
        levelsTotal: totals.total,
        stars: totals.stars,
        xp: totals.xp,
        stations,
        current: stations.findIndex(station => station.done < station.total),
    };
}

/** The card for a course that is passed, or null when it is not. */
export function buildCertificateCard(
    progress: AppProgress,
    courseId: string,
    name: string,
    pick: Pick,
): CertificateShareCard | null {
    const config = networkApp.findCourse(courseId);
    const course = COURSES.find(entry => entry.id === courseId);
    if (!config || !course || !isCourseComplete(networkApp, progress, config)) return null;
    const certificate = courseCertificate(networkApp, progress, config);
    if (!certificate) return null;
    return {
        kind: "certificate",
        courseId,
        courseName: pick(course.title),
        name,
        examPercent: certificate.examPercent ?? 100,
        stars: certificate.stars,
        maxStars: certificate.maxStars,
        levelsTotal: course.levels.length,
    };
}
