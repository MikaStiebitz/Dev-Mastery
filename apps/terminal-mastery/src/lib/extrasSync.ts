import { emptyExtras, type Extras, type ExtrasApp, type ExtrasSource } from "@mastery/account/extras";
import { syncedCertificates } from "@mastery/app/certificate";

import { terminalApp } from "~/app.config";
import { progressStore } from "~/lib/progress";

/**
 * What Terminal Mastery keeps besides level progress, as the account sync sees it: the final-exam
 * results. They live in the progress save as a best percentage per course; the account stores them as
 * "passed, and the best score out of 100". The rules (which course ids exist, how two copies merge)
 * are the account package's and the Worker's (`worker/src/extras.ts`).
 *
 * Earned certificates go along (course and day, never the name), so the hub can list them and give
 * them a public page.
 */

/** The ids the Worker's registry must name too: `test/worker-catalog.test.ts` checks them. */
export const TERMINAL_EXTRAS_APP: ExtrasApp = {
    id: "terminal",
    courses: terminalApp.courses.map(course => course.id),
    shopItems: [],
    arcadeGames: [],
};

function passPercent(course: string): number {
    return terminalApp.exams?.find(exam => exam.course === course)?.passPercent ?? 70;
}

export const terminalExtrasSource: ExtrasSource = {
    read(): Extras {
        const extras = emptyExtras();
        for (const [course, record] of Object.entries(progressStore.read().exams ?? {})) {
            if (!TERMINAL_EXTRAS_APP.courses.includes(course)) continue;
            const passed = record.percent >= passPercent(course);
            extras.exams[course] = {
                passed,
                ...(passed ? { passedAt: record.at } : {}),
                bestSolved: Math.round(record.percent),
                total: 100,
                attempts: 1,
                lastTaskIds: [],
            };
        }
        extras.certificates = syncedCertificates(terminalApp, progressStore.read());
        return extras;
    },

    write(merged) {
        // `recordExam` keeps the better result, so this only ever raises what the device has.
        const have = progressStore.read().exams ?? {};
        for (const [course, record] of Object.entries(merged.exams)) {
            if (record.total !== 100 || record.bestSolved <= (have[course]?.percent ?? -1)) continue;
            progressStore.recordExam(course, record.bestSolved);
        }
    },

    subscribe: onChange => progressStore.subscribe(onChange),
};
