import { describe, expect, it } from "vitest";

import { COURSES } from "~/content/courses";
import { drawExam, EXAM_SIZE, gradeExam, poolOf, seededRandom } from "~/lib/exam";
import { parseExamResults, withOutcome } from "~/lib/examResults";
import { emptyAnswer } from "~/lib/check";

import { solutionOf } from "./solutions";

describe("the exam draw", () => {
    for (const course of COURSES) {
        it(`${course.id}: draws ${EXAM_SIZE} distinct tasks from many levels, the same for the same seed`, () => {
            const sheet = drawExam(course, 42);
            expect(sheet).toHaveLength(EXAM_SIZE);
            expect(new Set(sheet.map(entry => entry.id)).size).toBe(EXAM_SIZE);
            expect(new Set(sheet.map(entry => entry.levelId)).size).toBeGreaterThanOrEqual(
                Math.min(EXAM_SIZE, course.levels.length) - 1,
            );
            expect(drawExam(course, 42).map(entry => entry.id)).toEqual(sheet.map(entry => entry.id));
            expect(drawExam(course, 43).map(entry => entry.id)).not.toEqual(sheet.map(entry => entry.id));
        });

        it(`${course.id}: a retake prefers tasks that were not on the last sheet`, () => {
            const first = drawExam(course, 1);
            const second = drawExam(
                course,
                2,
                first.map(entry => entry.id),
            );
            const repeated = second.filter(entry => first.some(other => other.id === entry.id));
            expect(repeated.length).toBeLessThan(first.length / 2);
        });
    }

    it("never draws more tasks than the course has", () => {
        const small = {
            ...COURSES[0]!,
            levels: [{ ...COURSES[0]!.levels[0]!, tasks: COURSES[0]!.levels[0]!.tasks.slice(0, 2) }],
        };
        expect(drawExam(small, 1)).toHaveLength(2);
    });

    it("has a deterministic generator in [0, 1)", () => {
        const random = seededRandom(7);
        const values = Array.from({ length: 50 }, random);
        expect(values.every(value => value >= 0 && value < 1)).toBe(true);
        expect(Array.from({ length: 50 }, seededRandom(7))).toEqual(values);
    });
});

describe("grading an exam", () => {
    const course = COURSES[0]!;
    const sheet = drawExam(course, 5);

    it("scores a perfect sheet 100% and passes", () => {
        const answers = Object.fromEntries(sheet.map(entry => [entry.id, solutionOf(entry.task)]));
        expect(gradeExam(sheet, answers, 70)).toMatchObject({ solved: EXAM_SIZE, percent: 100, passed: true });
    });

    it("scores untouched answers low and fails", () => {
        const answers = Object.fromEntries(sheet.map(entry => [entry.id, emptyAnswer(entry.task)]));
        const grade = gradeExam(sheet, answers, 70);
        expect(grade.passed).toBe(false);
        expect(grade.percent).toBeLessThan(40);
    });

    it("passes exactly at the threshold", () => {
        const answers = Object.fromEntries(sheet.map(entry => [entry.id, solutionOf(entry.task)]));
        const need = Math.ceil(EXAM_SIZE * 0.7);
        sheet.slice(need).forEach(entry => delete answers[entry.id]);
        const grade = gradeExam(sheet, answers, 70);
        expect(grade.solved).toBe(need);
        expect(grade.passed).toBe(true);
        delete answers[sheet[0]!.id];
        expect(gradeExam(sheet, answers, 70).passed).toBe(false);
    });

    it("pool lists every task of the course", () => {
        expect(poolOf(course)).toHaveLength(course.levels.reduce((sum, level) => sum + level.tasks.length, 0));
    });
});

describe("stored exam results", () => {
    const outcome = (passed: boolean, solved: number, at = 1_000) => ({
        course: "beginner",
        solved,
        total: 12,
        passed,
        taskIds: ["a/t1"],
        finishedAt: at,
    });

    it("keeps a pass and the best result when a later attempt is worse", () => {
        let results = withOutcome({}, outcome(true, 11, 1_000));
        results = withOutcome(results, outcome(false, 5, 9_000));
        expect(results.beginner).toMatchObject({
            passed: true,
            bestSolved: 11,
            attempts: 2,
            passedAt: new Date(1_000).toISOString(),
        });
    });

    it("survives garbage in storage", () => {
        expect(parseExamResults("not json")).toEqual({});
        expect(parseExamResults(JSON.stringify({ beginner: { passed: "yes" } }))).toEqual({});
        expect(parseExamResults(null)).toEqual({});
    });
});
