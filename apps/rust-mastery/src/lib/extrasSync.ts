import { emptyExtras, type Extras, type ExtrasApp, type ExtrasSource } from "@mastery/account/extras";

import { rustApp } from "~/app.config";
import { adoptExamResults, readExamResults, subscribeExamResults } from "~/lib/examResults";
import { progressStore } from "~/lib/progress";

/**
 * What Rust Mastery keeps on a device besides level progress, as the account sync sees it: the final-exam
 * results. There is no shop or arcade here. Certificates are derived (every level done + exam
 * passed), so the account only needs the exams; a pass merged in from another device is also
 * recorded in the framework's progress, which is what achievements and certificates read.
 *
 * The ids must be the Worker's (`worker/src/extras.ts`); `test/extrasParity.test.ts` checks them.
 */
export const RUST_EXTRAS_APP: ExtrasApp = {
    id: "rust",
    courses: rustApp.courses.map(course => course.id),
    shopItems: [],
    arcadeGames: [],
};

export const rustExtrasSource: ExtrasSource = {
    read(): Extras {
        const extras = emptyExtras();
        for (const [course, record] of Object.entries(readExamResults())) {
            extras.exams[course] = { ...record, lastTaskIds: [...record.lastTaskIds] };
        }
        const passed = Object.entries(readExamResults()).filter(([, record]) => record.passed);
        extras.certificates = {
            kept: passed.map(([course]) => course),
            issued: Object.fromEntries(
                passed.flatMap(([course, record]) => (record.passedAt ? [[course, record.passedAt]] : [])),
            ),
        };
        return extras;
    },

    write(merged) {
        adoptExamResults(
            Object.fromEntries(
                Object.entries(merged.exams).map(([course, record]) => [
                    course,
                    {
                        passed: record.passed,
                        bestSolved: record.bestSolved,
                        total: record.total,
                        attempts: record.attempts,
                        lastTaskIds: [...record.lastTaskIds],
                        ...(record.passedAt === undefined ? {} : { passedAt: record.passedAt }),
                    },
                ]),
            ),
        );
        for (const [course, record] of Object.entries(merged.exams)) {
            if (!record.passed) continue;
            const pass = rustApp.exams?.find(exam => exam.course === course)?.passPercent ?? 70;
            const best = record.total === 0 ? 0 : Math.round((record.bestSolved / record.total) * 100);
            progressStore.recordExam(course, Math.max(pass, best));
        }
    },

    subscribe: onChange => subscribeExamResults(onChange),
};
