import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { getAvailableStagesForDifficulty } from "~/config/difficulties";
import { CERTIFICATE_ISSUED_STORAGE_KEY, getCertificates } from "~/lib/certificate";
import { getStageLevelIds } from "~/lib/courseProgress";
import {
    FINISHED_BEFORE_2027_STORAGE_KEY,
    KEPT_CERTIFICATES_STORAGE_KEY,
    LEGACY_CERTIFICATES_STORAGE_KEY,
    LEVELS_ADDED_2026_12_03,
    LEVELS_ADDED_2027_01_04,
    PRE_EXAM_CERTIFICATES_STORAGE_KEY,
    finishedBeforeNewLevels,
    finishedLegacyCourse,
    getCertificateExamStatus,
    getCourseExamState,
    getGrandfatheredCourses,
    getKeptCertificates,
    isCourseFinished,
} from "~/lib/exam/status";
import { ProgressManager, mergeExamRecords } from "~/models/ProgressManager";
import type { DifficultyLevel, ExamRecord } from "~/types";

/** Every level of a course, as UserProgress.completedLevels records it. */
function allLevelsOf(course: DifficultyLevel): Record<string, number[]> {
    return Object.fromEntries(getAvailableStagesForDifficulty(course).map(stage => [stage, getStageLevelIds(stage)]));
}

const record = (overrides: Partial<ExamRecord> = {}): ExamRecord => ({
    passed: false,
    passedAt: null,
    bestSolved: 2,
    total: 4,
    bestPassDurationMs: null,
    attempts: 1,
    lastTaskIds: [],
    lastSolved: 2,
    lastPassed: false,
    ...overrides,
});

describe("getCourseExamState", () => {
    it("is locked while a level of the course is open", () => {
        const almost = allLevelsOf("beginner");
        const firstStage = Object.keys(almost)[0]!;
        almost[firstStage] = almost[firstStage]!.slice(1);
        expect(getCourseExamState("beginner", almost, null, false)).toBe("locked");
        expect(getCourseExamState("beginner", {}, null, false)).toBe("locked");
    });

    it("is ready once every level is cleared", () => {
        expect(getCourseExamState("beginner", allLevelsOf("beginner"), null, false)).toBe("ready");
        expect(getCourseExamState("beginner", allLevelsOf("beginner"), record(), false)).toBe("ready");
    });

    it("is passed while every level is cleared, and locked again when levels are open", () => {
        const passed = record({ passed: true, passedAt: "2026-12-03T10:00:00.000Z" });
        expect(getCourseExamState("advanced", allLevelsOf("advanced"), passed, false)).toBe("passed");
        // A reset elsewhere, or levels added to the course since: the pass waits for them.
        expect(getCourseExamState("advanced", {}, passed, false)).toBe("locked");
    });

    it("keeps an already issued certificate, without the exam", () => {
        expect(getCourseExamState("pro", allLevelsOf("pro"), null, true)).toBe("grandfathered");
        // Issued or not, an unfinished course is still locked.
        expect(getCourseExamState("pro", {}, null, true)).toBe("locked");
    });
});

describe("certificate status from progress", () => {
    beforeEach(() => {
        localStorage.clear();
    });

    it("grandfathers the certificates issued before the exam, ignoring junk", () => {
        localStorage.setItem(
            CERTIFICATE_ISSUED_STORAGE_KEY,
            JSON.stringify({ beginner: "2026-11-01T08:00:00.000Z", advanced: "not a date", expert: "2026-11-01" }),
        );
        expect(getGrandfatheredCourses()).toEqual({ beginner: true });
        expect(JSON.parse(localStorage.getItem(PRE_EXAM_CERTIFICATES_STORAGE_KEY)!)).toEqual(["beginner"]);
    });

    it("never grandfathers a certificate issued after the exam came", () => {
        // First read on this device: nothing was issued yet.
        expect(getGrandfatheredCourses()).toEqual({});
        // Then the exam is passed and the certificate downloaded, which writes an issued date.
        localStorage.setItem(CERTIFICATE_ISSUED_STORAGE_KEY, JSON.stringify({ advanced: "2026-12-04T08:00:00.000Z" }));
        expect(getGrandfatheredCourses()).toEqual({});
    });

    it("treats unreadable stores as nothing grandfathered", () => {
        localStorage.setItem(CERTIFICATE_ISSUED_STORAGE_KEY, "{broken");
        expect(getGrandfatheredCourses()).toEqual({});
        localStorage.setItem(PRE_EXAM_CERTIFICATES_STORAGE_KEY, JSON.stringify(["pro", "expert", 3]));
        expect(getGrandfatheredCourses()).toEqual({ pro: true });
    });

    it("turns a passed exam into an earned certificate, and only with every level done", () => {
        const pm = new ProgressManager();
        pm.recordExamResult({
            course: "beginner",
            solved: 3,
            total: 4,
            passed: true,
            durationMs: 400_000,
            finishedAt: Date.UTC(2026, 11, 3),
            taskIds: ["a", "b", "c", "d"],
        });

        const status = getCertificateExamStatus(pm);
        expect(status.passed).toEqual({ beginner: { solved: 3, total: 4 } });

        const withLevels = getCertificates(allLevelsOf("beginner"), status).find(c => c.difficultyId === "beginner")!;
        expect(withLevels).toMatchObject({ earned: true, examPending: false, exam: { solved: 3, total: 4 } });

        const withoutLevels = getCertificates({}, status).find(c => c.difficultyId === "beginner")!;
        expect(withoutLevels.earned).toBe(false);
    });

    it("leaves the certificate pending while the exam is not passed", () => {
        const pm = new ProgressManager();
        pm.recordExamResult({
            course: "beginner",
            solved: 1,
            total: 4,
            passed: false,
            durationMs: 720_000,
            finishedAt: Date.UTC(2026, 11, 3),
            taskIds: ["a", "b", "c", "d"],
        });
        const certificate = getCertificates(allLevelsOf("beginner"), getCertificateExamStatus(pm)).find(
            c => c.difficultyId === "beginner",
        )!;
        expect(certificate).toMatchObject({ levelsComplete: true, earned: false, examPending: true, exam: null });
    });
});

/** Every level of a course that none of the given waves added. */
function levelsWithout(
    course: DifficultyLevel,
    ...waves: Readonly<Record<string, readonly number[]>>[]
): Record<string, number[]> {
    return Object.fromEntries(
        getAvailableStagesForDifficulty(course).map(stage => [
            stage,
            getStageLevelIds(stage).filter(id => !waves.some(wave => (wave[stage] ?? []).includes(id))),
        ]),
    );
}

/** Every level a course had before 2026-12-03: what a player who finished it back then has. */
const legacyLevelsOf = (course: DifficultyLevel) =>
    levelsWithout(course, LEVELS_ADDED_2026_12_03, LEVELS_ADDED_2027_01_04);

/** A ProgressManager whose save already holds these cleared levels. */
function managerWith(completedLevels: Record<string, number[]>): ProgressManager {
    const pm = new ProgressManager();
    for (const [stage, levels] of Object.entries(completedLevels)) {
        for (const level of levels) pm.completeLevel(stage, level);
    }
    return pm;
}

describe("certificates are kept (discussion #151)", () => {
    beforeEach(() => {
        localStorage.clear();
    });

    it("knows which levels every course gained on 2026-12-03", () => {
        for (const [stage, levels] of Object.entries(LEVELS_ADDED_2026_12_03)) {
            for (const level of levels) expect(getStageLevelIds(stage)).toContain(level);
        }
        for (const course of ["beginner", "advanced", "pro"] as const) {
            expect(finishedLegacyCourse(course, legacyLevelsOf(course))).toBe(true);
            expect(finishedLegacyCourse(course, allLevelsOf(course))).toBe(true);
            expect(finishedLegacyCourse(course, {})).toBe(false);
        }
    });

    it("gives back the certificate of a course finished before the new levels and the exam", () => {
        const pm = managerWith({ ...legacyLevelsOf("beginner"), ...legacyLevelsOf("pro") });
        const certificates = getCertificates(pm.getProgress().completedLevels, getCertificateExamStatus(pm));
        const beginner = certificates.find(c => c.difficultyId === "beginner")!;
        expect(beginner).toMatchObject({ earned: true, levelsComplete: false, examPending: false, exam: null });
        // It vouches for the course as it was: the levels that were done, not the ones added since.
        expect(beginner.levelsCertified).toBe(beginner.levelsDone);
        expect(beginner.levelsCertified).toBeLessThan(beginner.levelsTotal);
        expect(certificates.find(c => c.difficultyId === "pro")!.earned).toBe(true);
        expect(certificates.find(c => c.difficultyId === "advanced")!.earned).toBe(false);
        expect(JSON.parse(localStorage.getItem(LEGACY_CERTIFICATES_STORAGE_KEY)!)).toEqual(["beginner", "pro"]);
    });

    it("does not hand the old deal to someone who finishes the old levels later", () => {
        // First look on this device: some progress, no course finished. The snapshot is frozen.
        const pm = managerWith({ Intro: [1, 2] });
        expect(getKeptCertificates(pm.getProgress().completedLevels)).toEqual({});
        expect(JSON.parse(localStorage.getItem(LEGACY_CERTIFICATES_STORAGE_KEY)!)).toEqual([]);

        const later = managerWith(legacyLevelsOf("beginner"));
        const beginner = getCertificates(later.getProgress().completedLevels, getCertificateExamStatus(later)).find(
            c => c.difficultyId === "beginner",
        )!;
        expect(beginner.earned).toBe(false);
    });

    it("waits for progress before freezing the snapshot (a sign-in may still bring the save)", () => {
        expect(getKeptCertificates({})).toEqual({});
        expect(localStorage.getItem(LEGACY_CERTIFICATES_STORAGE_KEY)).toBeNull();
        expect(getKeptCertificates(legacyLevelsOf("advanced"))).toEqual({ advanced: true });
    });

    it("keeps an issued certificate even when its course grows", () => {
        localStorage.setItem(LEGACY_CERTIFICATES_STORAGE_KEY, "[]");
        localStorage.setItem(CERTIFICATE_ISSUED_STORAGE_KEY, JSON.stringify({ advanced: "2026-12-05T08:00:00.000Z" }));
        const almost = allLevelsOf("advanced");
        const firstStage = Object.keys(almost)[0]!;
        almost[firstStage] = almost[firstStage]!.slice(1);
        const cert = getCertificates(almost, { kept: getKeptCertificates(almost) }).find(
            c => c.difficultyId === "advanced",
        )!;
        expect(cert.earned).toBe(true);
    });

    it("remembers a certificate earned now, so a later level cannot take it back", () => {
        localStorage.setItem(LEGACY_CERTIFICATES_STORAGE_KEY, "[]");
        const pm = managerWith(allLevelsOf("beginner"));
        pm.recordExamResult({
            course: "beginner",
            solved: 4,
            total: 4,
            passed: true,
            durationMs: 300_000,
            finishedAt: Date.UTC(2026, 11, 7),
            taskIds: ["a", "b", "c", "d"],
        });
        getCertificateExamStatus(pm);
        expect(JSON.parse(localStorage.getItem(KEPT_CERTIFICATES_STORAGE_KEY)!)).toEqual(["beginner"]);

        // A level added later is a level this save has not cleared.
        const grown = allLevelsOf("beginner");
        const lastStage = Object.keys(grown).at(-1)!;
        grown[lastStage] = grown[lastStage]!.slice(0, -1);
        const cert = getCertificates(grown, getCertificateExamStatus(pm)).find(c => c.difficultyId === "beginner")!;
        expect(cert).toMatchObject({ earned: true, levelsComplete: false, exam: { solved: 4, total: 4 } });
    });
});

describe("courses finished before the levels of 2027-01-04", () => {
    const BEFORE = new Date("2026-12-28T12:00:00.000Z");
    const AFTER = new Date("2027-01-10T12:00:00.000Z");
    const beforeNewLevels = (course: DifficultyLevel) => levelsWithout(course, LEVELS_ADDED_2027_01_04);

    beforeEach(() => {
        localStorage.clear();
        vi.useFakeTimers({ toFake: ["Date"] });
        vi.setSystemTime(BEFORE);
    });
    afterEach(() => {
        vi.useRealTimers();
    });

    const passedExam = (pm: ProgressManager, course: DifficultyLevel) =>
        pm.recordExamResult({
            course,
            solved: 4,
            total: 4,
            passed: true,
            durationMs: 300_000,
            finishedAt: Date.now(),
            taskIds: ["a", "b", "c", "d"],
        });

    it("names levels the game has, one in each course", () => {
        for (const [stage, levels] of Object.entries(LEVELS_ADDED_2027_01_04)) {
            for (const level of levels) expect(getStageLevelIds(stage)).toContain(level);
        }
        for (const course of ["beginner", "advanced", "pro"] as const) {
            const older = beforeNewLevels(course);
            expect(Object.values(older).flat()).toHaveLength(Object.values(allLevelsOf(course)).flat().length - 1);
            expect(finishedBeforeNewLevels(course, older)).toBe(true);
            expect(finishedBeforeNewLevels(course, legacyLevelsOf(course))).toBe(false);
        }
    });

    it("keeps the exam open, and the course finished after the day has passed", () => {
        const older = beforeNewLevels("advanced");
        expect(getCourseExamState("advanced", older, null, false)).toBe("ready");

        vi.setSystemTime(AFTER);
        expect(isCourseFinished("advanced", older)).toBe(true);
        expect(getCourseExamState("advanced", older, null, false)).toBe("ready");

        const pm = managerWith(older);
        passedExam(pm, "advanced");
        const cert = getCertificates(older, getCertificateExamStatus(pm)).find(c => c.difficultyId === "advanced")!;
        expect(cert).toMatchObject({ earned: true, levelsComplete: false, examPending: false });
        expect(cert.levelsCertified).toBe(cert.levelsDone);
    });

    it("shows the certificate as one exam away", () => {
        localStorage.setItem(LEGACY_CERTIFICATES_STORAGE_KEY, "[]");
        const pm = managerWith(beforeNewLevels("pro"));
        const cert = getCertificates(pm.getProgress().completedLevels, getCertificateExamStatus(pm)).find(
            c => c.difficultyId === "pro",
        )!;
        expect(cert).toMatchObject({ earned: false, examPending: true });
    });

    it("adds a course finished between the release and the day", () => {
        expect(isCourseFinished("beginner", { Intro: [1] })).toBe(false);
        expect(isCourseFinished("beginner", beforeNewLevels("beginner"))).toBe(true);
        expect(JSON.parse(localStorage.getItem(FINISHED_BEFORE_2027_STORAGE_KEY)!)).toEqual(["beginner"]);
    });

    it("does not count the older levels alone for someone who gets there later", () => {
        // Some progress before the day, no course finished: the list is frozen as it is.
        expect(isCourseFinished("beginner", { Intro: [1, 2] })).toBe(false);
        vi.setSystemTime(AFTER);
        expect(isCourseFinished("beginner", beforeNewLevels("beginner"))).toBe(false);
        expect(getCourseExamState("beginner", beforeNewLevels("beginner"), null, false)).toBe("locked");
        expect(isCourseFinished("beginner", allLevelsOf("beginner"))).toBe(true);
    });

    it("needs the progress to still show the finished course", () => {
        expect(isCourseFinished("pro", beforeNewLevels("pro"))).toBe(true);
        expect(isCourseFinished("pro", {})).toBe(false);
    });
});

describe("ProgressManager exam records", () => {
    beforeEach(() => {
        localStorage.clear();
    });

    const result = (overrides: Partial<Parameters<ProgressManager["recordExamResult"]>[0]> = {}) => ({
        course: "advanced" as DifficultyLevel,
        solved: 2,
        total: 4,
        passed: false,
        durationMs: 900_000,
        finishedAt: Date.UTC(2026, 11, 3, 10),
        taskIds: ["t1", "t2", "t3", "t4"],
        ...overrides,
    });

    it("has no record before the first attempt", () => {
        const pm = new ProgressManager();
        expect(pm.getExamRecord("advanced")).toBeNull();
        expect(pm.hasPassedExam("advanced")).toBe(false);
    });

    it("keeps the first pass, the best score and the fastest pass", () => {
        const pm = new ProgressManager();
        pm.recordExamResult(result());
        pm.recordExamResult(
            result({ solved: 3, passed: true, durationMs: 800_000, finishedAt: Date.UTC(2026, 11, 4) }),
        );
        pm.recordExamResult(
            result({ solved: 4, passed: true, durationMs: 500_000, finishedAt: Date.UTC(2026, 11, 5) }),
        );
        pm.recordExamResult(result({ solved: 1, passed: false, durationMs: 900_000, taskIds: ["x1", "x2"] }));

        expect(pm.getExamRecord("advanced")).toEqual({
            passed: true,
            passedAt: new Date(Date.UTC(2026, 11, 4)).toISOString(),
            bestSolved: 4,
            total: 4,
            bestPassDurationMs: 500_000,
            attempts: 4,
            lastTaskIds: ["x1", "x2"],
            lastSolved: 1,
            lastPassed: false,
        });
        expect(pm.hasPassedExam("advanced")).toBe(true);
        expect(pm.hasPassedExam("pro")).toBe(false);
    });

    it("survives a reload and is wiped by a full reset", () => {
        new ProgressManager().recordExamResult(result({ passed: true, solved: 3 }));
        const reloaded = new ProgressManager();
        expect(reloaded.hasPassedExam("advanced")).toBe(true);

        reloaded.resetProgress();
        expect(reloaded.getExamRecord("advanced")).toBeNull();
    });

    it("keeps a pass that another tab recorded after this one loaded", () => {
        const stale = new ProgressManager(); // the home page, open in another tab
        new ProgressManager().recordExamResult(result({ passed: true, solved: 4, durationMs: 400_000 }));

        stale.setCurrentLevel("Merge", 2); // any save from the stale tab
        expect(new ProgressManager().getExamRecord("advanced")).toMatchObject({ passed: true, bestSolved: 4 });

        // And a result the stale tab records itself builds on the stored one.
        stale.recordExamResult(result({ passed: false, solved: 1, taskIds: ["x"] }));
        expect(new ProgressManager().getExamRecord("advanced")).toMatchObject({
            passed: true,
            bestSolved: 4,
            bestPassDurationMs: 400_000,
            attempts: 2,
            lastTaskIds: ["x"],
            lastPassed: false,
        });
    });

    it("forgets exam results on a reset, whatever an older copy says", () => {
        const pm = new ProgressManager();
        pm.recordExamResult(result({ passed: true, solved: 3 }));
        pm.clearExamResults();
        expect(new ProgressManager().getExamRecord("advanced")).toBeNull();

        pm.recordExamResult(result({ passed: true, solved: 3 }));
        pm.resetProgress();
        expect(new ProgressManager().getExamRecord("advanced")).toBeNull();
    });

    it("merges two copies of a record field by field", () => {
        const a = record({
            passed: true,
            passedAt: "2026-12-05T00:00:00.000Z",
            bestSolved: 3,
            bestPassDurationMs: 600_000,
            attempts: 2,
        });
        const b = record({
            passed: true,
            passedAt: "2026-12-04T00:00:00.000Z",
            bestSolved: 4,
            bestPassDurationMs: 700_000,
            attempts: 3,
            lastTaskIds: ["n"],
            lastSolved: 4,
            lastPassed: true,
        });
        expect(mergeExamRecords(a, b)).toEqual({
            passed: true,
            passedAt: "2026-12-04T00:00:00.000Z",
            bestSolved: 4,
            total: 4,
            bestPassDurationMs: 600_000,
            attempts: 3,
            lastTaskIds: ["n"],
            lastSolved: 4,
            lastPassed: true,
        });
        expect(mergeExamRecords(undefined, b)).toEqual(b);
    });

    it("hands out copies, so a caller cannot change the record", () => {
        const pm = new ProgressManager();
        pm.recordExamResult(result());
        const copy = pm.getExamRecord("advanced")!;
        copy.lastTaskIds.push("hacked");
        copy.passed = true;
        expect(pm.getExamRecord("advanced")).toMatchObject({ passed: false, lastTaskIds: ["t1", "t2", "t3", "t4"] });
    });
});
