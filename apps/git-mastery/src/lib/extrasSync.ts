import {
    emptyExtras,
    type Extras,
    type ExtrasApp,
    type ExtrasSource,
    type ExamRecord as SyncedExam,
} from "@mastery/account/extras";

import { CERTIFICATE_ISSUED_STORAGE_KEY } from "~/lib/certificate";
import {
    CERTIFICATES_CHANGE_EVENT,
    getGrandfatheredCourses,
    getKeptCertificates,
    rememberEarnedCertificates,
} from "~/lib/exam/status";
import { EXAM_COURSES } from "~/lib/exam/rules";
import { ProgressManager } from "~/models/ProgressManager";
import type { DifficultyLevel, ExamRecord } from "~/types";

/**
 * What Git Mastery keeps on this device that its ledger does not: final-exam results and earned
 * certificates (their issue dates, never the name on them). The rules (which ids exist, how two
 * copies merge) are the account package's and the Worker's; this file says where each part lives
 * here. Level progress, coins, the shop and the minigames are the ledger's and not touched.
 * `<ExtrasSyncRoot>` runs the sync.
 */

export const GIT_EXTRAS_APP: ExtrasApp = {
    id: "git",
    courses: EXAM_COURSES,
    shopItems: [],
    arcadeGames: [],
};

function toSynced(record: ExamRecord): SyncedExam {
    const synced: SyncedExam = {
        passed: record.passed,
        bestSolved: record.bestSolved,
        total: record.total,
        attempts: record.attempts,
        lastTaskIds: [...record.lastTaskIds],
        lastSolved: record.lastSolved,
        lastPassed: record.lastPassed,
    };
    if (record.passedAt) synced.passedAt = record.passedAt;
    if (record.bestPassDurationMs !== null) synced.bestPassDurationMs = record.bestPassDurationMs;
    return synced;
}

function fromSynced(record: SyncedExam): ExamRecord {
    return {
        passed: record.passed,
        passedAt: record.passedAt ?? null,
        bestSolved: record.bestSolved,
        total: record.total,
        bestPassDurationMs: record.bestPassDurationMs ?? null,
        attempts: record.attempts,
        lastTaskIds: [...record.lastTaskIds],
        lastSolved: record.lastSolved ?? record.bestSolved,
        lastPassed: record.lastPassed ?? record.passed,
    };
}

function readIssued(): Record<string, string> {
    try {
        const parsed: unknown = JSON.parse(localStorage.getItem(CERTIFICATE_ISSUED_STORAGE_KEY) ?? "{}");
        if (!parsed || typeof parsed !== "object") return {};
        return Object.fromEntries(
            Object.entries(parsed).filter(
                (entry): entry is [string, string] =>
                    typeof entry[1] === "string" && Number.isFinite(Date.parse(entry[1])),
            ),
        );
    } catch {
        return {};
    }
}

export function createGitExtrasSource(progressManager: ProgressManager): ExtrasSource {
    return {
        read(): Extras {
            const extras = emptyExtras();
            for (const course of EXAM_COURSES) {
                const record = progressManager.getExamRecord(course);
                if (record) extras.exams[course] = toSynced(record);
            }
            const kept = getKeptCertificates(progressManager.getProgress().completedLevels);
            extras.certificates = {
                kept: EXAM_COURSES.filter(course => kept[course] === true),
                issued: Object.fromEntries(
                    Object.entries(readIssued()).filter(([course]) => EXAM_COURSES.includes(course as DifficultyLevel)),
                ),
            };
            return extras;
        },

        write(merged) {
            // Freeze which certificates were issued before the exam existed *before* taking in issue
            // dates from another device, or those would be counted as issued without it.
            getGrandfatheredCourses();

            progressManager.adoptExamResults(
                Object.fromEntries(
                    Object.entries(merged.exams).map(([course, record]) => [course, fromSynced(record)]),
                ),
            );
            rememberEarnedCertificates(merged.certificates.kept as DifficultyLevel[]);

            const issued = readIssued();
            let changed = false;
            for (const [course, date] of Object.entries(merged.certificates.issued)) {
                const current = issued[course];
                if (current === undefined || Date.parse(date) < Date.parse(current)) {
                    issued[course] = date;
                    changed = true;
                }
            }
            if (changed) {
                try {
                    localStorage.setItem(CERTIFICATE_ISSUED_STORAGE_KEY, JSON.stringify(issued));
                    window.dispatchEvent(new Event(CERTIFICATES_CHANGE_EVENT));
                } catch {
                    // Blocked storage: the certificate still shows, the issue date is just not kept.
                }
            }
        },

        subscribe(onChange) {
            const onStorage = (event: StorageEvent) => {
                if (
                    event.key === null ||
                    event.key.startsWith("gitmastery-certificate") ||
                    event.key === "git-game-progress"
                )
                    onChange();
            };
            window.addEventListener(ProgressManager.CHANGE_EVENT, onChange);
            window.addEventListener(CERTIFICATES_CHANGE_EVENT, onChange);
            window.addEventListener("storage", onStorage);
            return () => {
                window.removeEventListener(ProgressManager.CHANGE_EVENT, onChange);
                window.removeEventListener(CERTIFICATES_CHANGE_EVENT, onChange);
                window.removeEventListener("storage", onStorage);
            };
        },
    };
}
