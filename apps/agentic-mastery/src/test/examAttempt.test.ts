import { describe, expect, it } from "vitest";

import { drawExam } from "~/components/exam/ExamPage";
import { COURSES } from "~/content";
import { attemptFits, clearAttempt, loadAttempt, saveAttempt, type ExamAttempt } from "~/lib/examAttempt";

function memoryStorage(initial?: string) {
    const data = new Map<string, string>();
    if (initial !== undefined) data.set("agentic-mastery-exam-attempt", initial);
    return {
        data,
        getItem: (key: string) => data.get(key) ?? null,
        setItem: (key: string, value: string) => void data.set(key, value),
        removeItem: (key: string) => void data.delete(key),
    };
}

describe("an exam in progress", () => {
    const course = COURSES[0]!;
    const seed = "1765000000000-0.42";
    const questions = drawExam(course.exam, seed);

    it("comes back after a reload: same course, same question, same answers, same questions", () => {
        const storage = memoryStorage();
        const answers: number[][] = [];
        answers[0] = [1];
        answers[2] = [0];
        saveAttempt({ courseId: course.id, seed, index: 2, answers }, storage);
        const restored = loadAttempt(course.id, storage);
        // The skipped slot (question 2 not answered yet) comes back as "nothing picked".
        expect(restored).toEqual({ courseId: course.id, seed, index: 2, answers: [[1], [], [0]] });
        expect(attemptFits(restored!, questions)).toBe(true);
        expect(drawExam(course.exam, restored!.seed).map(question => question.id)).toEqual(
            questions.map(question => question.id),
        );
    });

    it("belongs to one course and ends when it is handed in", () => {
        const storage = memoryStorage();
        saveAttempt({ courseId: course.id, seed, index: 0, answers: [] }, storage);
        expect(loadAttempt("another-course", storage)).toBeNull();
        clearAttempt(storage);
        expect(loadAttempt(course.id, storage)).toBeNull();
    });

    it("ignores anything in storage that is not an attempt", () => {
        for (const junk of [
            "",
            "not json",
            "null",
            "[]",
            "42",
            JSON.stringify({ courseId: course.id }),
            JSON.stringify({ courseId: course.id, seed: "", index: 0, answers: [] }),
            JSON.stringify({ courseId: course.id, seed, index: -1, answers: [] }),
            JSON.stringify({ courseId: course.id, seed, index: 1.5, answers: [] }),
            JSON.stringify({ courseId: course.id, seed, index: 0, answers: "x" }),
            JSON.stringify({ courseId: course.id, seed, index: 0, answers: [[-1]] }),
            JSON.stringify({ courseId: course.id, seed, index: 0, answers: [["0"]] }),
        ]) {
            expect(loadAttempt(course.id, memoryStorage(junk)), junk).toBeNull();
        }
        const broken = {
            getItem: () => {
                throw new Error("denied");
            },
            setItem: () => {
                throw new Error("denied");
            },
            removeItem: () => {
                throw new Error("denied");
            },
        };
        expect(loadAttempt(course.id, broken)).toBeNull();
        expect(() => saveAttempt({ courseId: course.id, seed, index: 0, answers: [] }, broken)).not.toThrow();
        expect(() => clearAttempt(broken)).not.toThrow();
        expect(loadAttempt(course.id, null)).toBeNull();
    });

    it("is dropped when it no longer fits the questions (the pool changed since)", () => {
        const attempt = (patch: Partial<ExamAttempt>): ExamAttempt => ({
            courseId: course.id,
            seed,
            index: 0,
            answers: [],
            ...patch,
        });
        expect(attemptFits(attempt({}), questions)).toBe(true);
        expect(attemptFits(attempt({ index: questions.length }), questions)).toBe(false);
        expect(attemptFits(attempt({ answers: questions.map(() => [0]).concat([[0]]) }), questions)).toBe(false);
        expect(attemptFits(attempt({ answers: [[questions[0]!.choices.length]] }), questions)).toBe(false);
        const single = questions.findIndex(question => !question.multiple);
        const twoPicked: number[][] = questions.map(() => []);
        twoPicked[single] = [0, 1];
        expect(attemptFits(attempt({ answers: twoPicked }), questions)).toBe(false);
        expect(attemptFits(attempt({}), [])).toBe(false);
    });
});
