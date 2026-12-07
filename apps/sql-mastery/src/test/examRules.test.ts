import { beforeEach, describe, expect, it } from "vitest";

import { courseLevels, findCourse } from "~/content";
import { findExam } from "~/content/exams";
import {
    CERTIFICATE_ISSUED_KEY,
    getCertificate,
    getCertificateId,
    getIssued,
    getLinkedInAddToProfileUrl,
    issueCertificate,
} from "~/lib/certificate";
import {
    EXAM_RESULTS_KEY,
    parseExamResults,
    readExamResults,
    recordExamOutcome,
    withOutcome,
} from "~/lib/exam/results";
import {
    attemptStorageKey,
    clearAttempt,
    createAttempt,
    drawExamTasks,
    examDraftKey,
    formatClock,
    gradeExam,
    journalStorageKey,
    loadAttempt,
    loadJournals,
    markSolved,
    nextUnsolvedIndex,
    remainingMs,
    saveAttempt,
    saveJournals,
    taskCount,
    type ExamOutcome,
} from "~/lib/exam/rules";
import { EMPTY_PROGRESS, type Progress } from "~/lib/progress";

const beginner = findCourse("beginner")!;
const exam = findExam("beginner")!;
const known = new Set(exam.pool.map(task => task.id));

const allDone = (courseId: string): Progress => ({
    version: 1,
    levels: Object.fromEntries(
        courseLevels(findCourse(courseId)!).map(entry => [entry.level.id, { stars: 3, at: "2026-01-01T00:00:00Z" }]),
    ),
});

const outcome = (overrides: Partial<ExamOutcome> = {}): ExamOutcome => ({
    course: "beginner",
    taskIds: ["a", "b", "c", "d"],
    solvedIds: ["a", "b", "c"],
    solved: 3,
    total: 4,
    passed: true,
    durationMs: 60_000,
    finishedAt: Date.parse("2026-12-07T10:00:00Z"),
    reason: "submitted",
    ...overrides,
});

beforeEach(() => localStorage.clear());

describe("drawing tasks", () => {
    it("draws one task per slot, in slot order", () => {
        const drawn = drawExamTasks(exam.pool, [], () => 0);
        expect(drawn.map(task => task.slot)).toEqual([1, 2, 3, 4]);
        expect(drawn).toHaveLength(taskCount(exam));
    });

    it("avoids the previous attempt's tasks where a slot has another", () => {
        const first = drawExamTasks(exam.pool, [], () => 0);
        const second = drawExamTasks(
            exam.pool,
            first.map(task => task.id),
            () => 0,
        );
        for (let i = 0; i < first.length; i++) expect(second[i]!.id).not.toBe(first[i]!.id);
    });
});

describe("the attempt", () => {
    const start = Date.parse("2026-12-07T10:00:00Z");
    const tasks = drawExamTasks(exam.pool, [], () => 0);

    it("runs on the wall clock with the course's time", () => {
        const attempt = createAttempt(exam, tasks, start);
        expect(attempt.limitMs).toBe(exam.minutes * 60_000);
        expect(remainingMs(attempt, start + 60_000)).toBe(attempt.limitMs - 60_000);
        expect(remainingMs(attempt, start + attempt.limitMs + 1)).toBe(0);
        expect(formatClock(attempt.limitMs)).toBe(`${exam.minutes}:00`);
        expect(formatClock(59_001)).toBe("1:00");
        expect(formatClock(0)).toBe("0:00");
    });

    it("passes with the pass mark, and ends when the last task is solved", () => {
        let attempt = createAttempt(exam, tasks, start);
        attempt = markSolved(attempt, tasks[0]!.id, start + 1000);
        attempt = markSolved(attempt, tasks[0]!.id, start + 2000);
        attempt = markSolved(attempt, "not-in-the-attempt", start + 2000);
        expect(attempt.solved).toEqual([tasks[0]!.id]);
        expect(nextUnsolvedIndex(attempt)).toBe(1);
        expect(gradeExam(attempt, exam.passMark, start + 5000, "submitted").passed).toBe(false);

        for (const task of tasks.slice(1, 3)) attempt = markSolved(attempt, task.id, start + 3000);
        expect(gradeExam(attempt, exam.passMark, start + 5000, "submitted")).toMatchObject({
            passed: true,
            solved: 3,
            reason: "submitted",
        });

        attempt = markSolved(attempt, tasks[3]!.id, start + 4000);
        expect(attempt.completedAt).toBe(start + 4000);
        expect(nextUnsolvedIndex(attempt)).toBeNull();
        expect(gradeExam(attempt, exam.passMark, start + 9_000_000, "timeout")).toMatchObject({
            reason: "completed",
            durationMs: 4000,
        });
    });

    it("calls an attempt that ran out a timeout, with the time capped at the limit", () => {
        const attempt = createAttempt(exam, tasks, start);
        const result = gradeExam(attempt, exam.passMark, start + attempt.limitMs + 60_000, "submitted");
        expect(result.reason).toBe("timeout");
        expect(result.durationMs).toBe(attempt.limitMs);
    });

    it("survives a reload, and drops what is not well-formed", () => {
        const attempt = markSolved(createAttempt(exam, tasks, start), tasks[1]!.id, start + 10);
        saveAttempt(attempt);
        expect(loadAttempt("beginner", known)).toEqual(attempt);
        localStorage.setItem(attemptStorageKey("beginner"), JSON.stringify({ ...attempt, taskIds: ["nope"] }));
        expect(loadAttempt("beginner", known)).toBeNull();
        localStorage.setItem(attemptStorageKey("beginner"), "{broken");
        expect(loadAttempt("beginner", known)).toBeNull();
    });

    it("keeps journals per task and clears them, with the drafts, at the end", () => {
        saveJournals("beginner", { [tasks[0]!.id]: ["SELECT 1;"], [tasks[1]!.id]: [42 as unknown as string] });
        expect(
            loadJournals(
                "beginner",
                tasks.map(task => task.id),
            ),
        ).toEqual({ [tasks[0]!.id]: ["SELECT 1;"] });
        saveAttempt(createAttempt(exam, tasks, start));
        localStorage.setItem(examDraftKey(tasks[0]!.id), "SELECT");
        clearAttempt("beginner", [tasks[0]!.id]);
        expect(localStorage.getItem(attemptStorageKey("beginner"))).toBeNull();
        expect(localStorage.getItem(journalStorageKey("beginner"))).toBeNull();
        expect(localStorage.getItem(examDraftKey(tasks[0]!.id))).toBeNull();
    });
});

describe("exam results", () => {
    it("only improve: a pass and the best result stay", () => {
        let results = withOutcome({}, outcome({ solved: 2, solvedIds: ["a", "b"], passed: false }));
        expect(results.beginner).toMatchObject({ passed: false, bestSolved: 2, attempts: 1 });
        expect(results.beginner?.passedAt).toBeUndefined();
        results = withOutcome(results, outcome());
        expect(results.beginner).toMatchObject({ passed: true, bestSolved: 3, attempts: 2 });
        const passedAt = results.beginner!.passedAt;
        expect(passedAt).toBe("2026-12-07T10:00:00.000Z");
        results = withOutcome(results, outcome({ solved: 1, passed: false, taskIds: ["x"] }));
        expect(results.beginner).toMatchObject({ passed: true, bestSolved: 3, attempts: 3, passedAt });
        expect(results.beginner!.lastTaskIds).toEqual(["x"]);
    });

    it("are stored on this device and read back, dropping junk", () => {
        recordExamOutcome(outcome());
        expect(readExamResults().beginner?.passed).toBe(true);
        expect(JSON.parse(localStorage.getItem(EXAM_RESULTS_KEY)!).beginner.passed).toBe(true);
        expect(parseExamResults('{"beginner": {"passed": "yes"}}')).toEqual({});
        expect(parseExamResults("nonsense")).toEqual({});
    });
});

describe("certificates", () => {
    const passed = withOutcome({}, outcome());

    it("need every level and the passed exam", () => {
        expect(getCertificate(beginner, EMPTY_PROGRESS, passed)).toMatchObject({ earned: false, examPending: false });
        const levelsOnly = getCertificate(beginner, allDone("beginner"), {});
        expect(levelsOnly).toMatchObject({ earned: false, levelsComplete: true, examPending: true, exam: null });
        expect(getCertificate(beginner, allDone("beginner"), passed)).toMatchObject({
            earned: true,
            exam: { solved: 3, total: 4 },
        });
        // The advanced course's exam is its own.
        expect(getCertificate(findCourse("sql-advanced")!, allDone("sql-advanced"), passed).earned).toBe(false);
    });

    it("have a stable id per name, course and day", () => {
        const day = new Date("2026-12-07T12:00:00Z");
        const id = getCertificateId("Ada Lovelace", "beginner", day);
        expect(id).toMatch(/^SM-BEG-[0-9A-Z]{7}$/);
        expect(getCertificateId("  ada lovelace ", "beginner", day)).toBe(id);
        expect(getCertificateId("Ada Lovelace", "sql-advanced", day)).toMatch(/^SM-ADV-/);
        expect(getCertificateId("Ada Lovelace", "beginner", new Date("2026-12-08T12:00:00Z"))).not.toBe(id);
    });

    it("keep the first issue date when issued again", () => {
        expect(getIssued("beginner")).toBeUndefined();
        issueCertificate("beginner", "Ada", new Date("2026-12-07T12:00:00Z"));
        const again = issueCertificate("beginner", "Ada Lovelace", new Date("2027-01-02T12:00:00Z"));
        expect(again).toEqual({ date: "2026-12-07", name: "Ada Lovelace" });
        expect(getIssued("beginner")).toEqual(again);
        localStorage.setItem(CERTIFICATE_ISSUED_KEY, '{"beginner": {"date": "soon", "name": "x"}}');
        expect(getIssued("beginner")).toBeUndefined();
    });

    it("fill in LinkedIn's form with SQL Mastery as the issuer", () => {
        const url = new URL(
            getLinkedInAddToProfileUrl("SQL Fundamentals", "SM-BEG-ABC1234", new Date("2026-12-07T12:00:00Z")),
        );
        expect(url.searchParams.get("organizationName")).toBe("SQL Mastery");
        expect(url.searchParams.get("name")).toBe("SQL Mastery: SQL Fundamentals");
        expect(url.searchParams.get("issueMonth")).toBe("12");
        expect(url.searchParams.get("certId")).toBe("SM-BEG-ABC1234");
    });
});
