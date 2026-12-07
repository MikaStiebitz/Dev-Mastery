import { CERTIFICATE_ISSUED_STORAGE_KEY, type CertificateExamStatus } from "~/lib/certificate";
import { getAvailableStagesForDifficulty } from "~/config/difficulties";
import { getDifficultyProgress, getStageLevelIds } from "~/lib/courseProgress";
import type { ProgressManager } from "~/models/ProgressManager";
import type { DifficultyLevel, ExamRecord } from "~/types";
import { EXAM_COURSES, isExamCourse } from "./rules";

/**
 * Where a course's final exam stands for this player.
 *
 * - `locked`: levels are still open; the exam unlocks once every level of the course is cleared.
 *   A pass from before counts again once new or reset levels are cleared too.
 * - `ready`: every level cleared, exam not passed: the certificate is waiting for it.
 * - `passed`: every level cleared and the exam passed.
 * - `grandfathered`: the certificate was issued before the exam existed. It stays valid; the exam
 *   can still be taken, and passing it adds the exam to the certificate.
 */
export type CourseExamState = "locked" | "ready" | "passed" | "grandfathered";

/** Courses whose certificate was issued before the final exam existed, frozen on first read. */
export const PRE_EXAM_CERTIFICATES_STORAGE_KEY = "gitmastery-certificate-pre-exam";

/** Courses with a valid issued date in the certificate store, right now. */
function readIssuedCourses(): DifficultyLevel[] {
    const raw = localStorage.getItem(CERTIFICATE_ISSUED_STORAGE_KEY);
    const issued = raw ? (JSON.parse(raw) as Record<string, unknown>) : {};
    return EXAM_COURSES.filter(course => {
        const value = issued?.[course];
        return typeof value === "string" && !Number.isNaN(new Date(value).getTime());
    });
}

/**
 * Courses whose certificate stays valid without the exam, because it was issued before the exam
 * existed.
 *
 * An issued date alone cannot tell: once the exam is live, passing it and downloading the
 * certificate writes one too. So the first time this runs on a device, the courses issued so far
 * (which can only have been issued without an exam) are copied into a key of their own, and only
 * that copy counts from then on. Every write of an issued date happens after a certificate was
 * found earned, which reads this first, so the copy is always taken before anything new is issued.
 */
export function getGrandfatheredCourses(): Partial<Record<DifficultyLevel, boolean>> {
    try {
        const frozen = localStorage.getItem(PRE_EXAM_CERTIFICATES_STORAGE_KEY);
        let courses: DifficultyLevel[];
        if (frozen === null) {
            courses = readIssuedCourses();
            localStorage.setItem(PRE_EXAM_CERTIFICATES_STORAGE_KEY, JSON.stringify(courses));
        } else {
            const parsed: unknown = JSON.parse(frozen);
            courses = Array.isArray(parsed) ? parsed.filter(isExamCourse) : [];
        }
        return Object.fromEntries(courses.map(course => [course, true]));
    } catch {
        return {};
    }
}

// ── Certificates are kept ─────────────────────────────────────────────────────────────────────────
//
// A certificate, once earned, is never taken back: not when levels are added to its course, and not
// when a new rule (like the final exam) arrives. On 2026-12-03 both happened at once: every course got
// a new level and the exam started to gate the certificate, so players who had finished a course saw
// their certificate disappear (GitHub discussion #151). The keys below remember what was earned.

/** Fired on this page when a certificate is remembered or issued, for the account sync (storage events only reach other tabs). */
export const CERTIFICATES_CHANGE_EVENT = "gitmastery:certificates";

/** Courses whose certificate was earned on this device, under whatever rules applied then. */
export const KEPT_CERTIFICATES_STORAGE_KEY = "gitmastery-certificate-kept";

/** Courses finished under the level catalog from before 2026-12-03, frozen once on first read. */
export const LEGACY_CERTIFICATES_STORAGE_KEY = "gitmastery-certificate-legacy";

/** Levels added on 2026-12-03 (stage key → level ids). A course finished without them was finished then. */
export const LEVELS_ADDED_2026_12_03: Readonly<Record<string, readonly number[]>> = {
    Intro: [5],
    Files: [5],
    Remote: [5],
    Workflow: [5],
    TeamWork: [5],
    Reset: [5],
    Advanced: [5],
};

/** Every level the course had before 2026-12-03 is cleared: its certificate was earned back then. */
export function finishedLegacyCourse(course: DifficultyLevel, completedLevels: Record<string, number[]>): boolean {
    const stages = getAvailableStagesForDifficulty(course);
    if (stages.length === 0) return false;
    return stages.every(stage => {
        const added = LEVELS_ADDED_2026_12_03[stage] ?? [];
        const done = new Set(completedLevels[stage] ?? []);
        return getStageLevelIds(stage)
            .filter(id => !added.includes(id))
            .every(id => done.has(id));
    });
}

function readCourseList(key: string): DifficultyLevel[] | null {
    const raw = localStorage.getItem(key);
    if (raw === null) return null;
    const parsed: unknown = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter(isExamCourse) : [];
}

/**
 * Courses finished under the old catalog, the first time this runs on a device that has progress.
 *
 * Frozen like the pre-exam list: someone who starts now and skips the new levels does not get the old
 * deal. A device without any progress yet (say, before a sign-in brings the cloud save) writes
 * nothing, so the snapshot is taken once there is something to look at.
 */
function getLegacyCourses(completedLevels: Record<string, number[]>): DifficultyLevel[] {
    const frozen = readCourseList(LEGACY_CERTIFICATES_STORAGE_KEY);
    if (frozen !== null) return frozen;
    const played = Object.values(completedLevels).some(levels => Array.isArray(levels) && levels.length > 0);
    if (!played) return [];
    const courses = EXAM_COURSES.filter(course => finishedLegacyCourse(course, completedLevels));
    localStorage.setItem(LEGACY_CERTIFICATES_STORAGE_KEY, JSON.stringify(courses));
    return courses;
}

/** Remember that these courses' certificates are earned, so later changes cannot take them back. */
export function rememberEarnedCertificates(courses: DifficultyLevel[]): void {
    if (courses.length === 0) return;
    try {
        const kept = readCourseList(KEPT_CERTIFICATES_STORAGE_KEY) ?? [];
        const next = EXAM_COURSES.filter(course => kept.includes(course) || courses.includes(course));
        if (next.length !== kept.length) {
            localStorage.setItem(KEPT_CERTIFICATES_STORAGE_KEY, JSON.stringify(next));
            window.dispatchEvent(new Event(CERTIFICATES_CHANGE_EVENT));
        }
    } catch {
        // Blocked storage: the certificate shows while the progress says so, it just is not remembered.
    }
}

/**
 * Courses whose certificate stays earned whatever the levels and the exam say now: earned and
 * remembered before, issued (a download, print or share only happens for an earned certificate),
 * issued before the exam existed, or finished under the catalog from before 2026-12-03.
 */
export function getKeptCertificates(
    completedLevels: Record<string, number[]>,
): Partial<Record<DifficultyLevel, boolean>> {
    const courses = new Set<DifficultyLevel>(Object.keys(getGrandfatheredCourses()) as DifficultyLevel[]);
    try {
        for (const course of readCourseList(KEPT_CERTIFICATES_STORAGE_KEY) ?? []) courses.add(course);
        for (const course of readIssuedCourses()) courses.add(course);
        for (const course of getLegacyCourses(completedLevels)) courses.add(course);
    } catch {
        // Unreadable storage: keep what could be read.
    }
    return Object.fromEntries([...courses].map(course => [course, true]));
}

/**
 * What `getCertificates` needs to know about exams, read from progress and the issued dates.
 * Certificates earned right now are remembered on the way, so they are kept from then on.
 */
export function getCertificateExamStatus(progressManager: ProgressManager): CertificateExamStatus {
    const passed: CertificateExamStatus["passed"] = {};
    for (const course of EXAM_COURSES) {
        const record = progressManager.getExamRecord(course);
        if (record?.passed) passed[course] = { solved: record.bestSolved, total: record.total };
    }
    const grandfathered = getGrandfatheredCourses();
    const { completedLevels } = progressManager.getProgress();
    const earnedNow = EXAM_COURSES.filter(course => {
        const progress = getDifficultyProgress(course, completedLevels);
        const levelsComplete = progress.levelsTotal > 0 && progress.levelsDone === progress.levelsTotal;
        return levelsComplete && (passed[course] !== undefined || grandfathered[course] === true);
    });
    rememberEarnedCertificates(earnedNow);
    return { passed, grandfathered, kept: getKeptCertificates(completedLevels) };
}

export function getCourseExamState(
    course: DifficultyLevel,
    completedLevels: Record<string, number[]>,
    record: ExamRecord | null,
    grandfathered: boolean,
): CourseExamState {
    const progress = getDifficultyProgress(course, completedLevels);
    if (progress.levelsTotal === 0 || progress.levelsDone < progress.levelsTotal) return "locked";
    if (record?.passed) return "passed";
    return grandfathered ? "grandfathered" : "ready";
}
