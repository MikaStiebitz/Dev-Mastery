import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it } from "vitest";

import { parseBlocks, RichText } from "~/components/RichText";
import { pythonApp } from "~/app.config";
import { ALL_LEVELS, COURSE_EXAMS, COURSE_IDS, COURSE_LEVELS } from "~/content";
import { certificateId } from "~/lib/certificate";
import { examPercent, passPercent, taskScore } from "~/lib/exam";
import { PYTHON_EXTRAS_APP, pythonExtrasSource } from "~/lib/extrasSync";
import { progressStore } from "~/lib/progress";
import { de } from "~/translations/de";
import { en } from "~/translations/en";

describe("the app definition", () => {
    it("has the three courses, in teaching order, with every level from the content", () => {
        expect(pythonApp.id).toBe("python");
        expect(pythonApp.courses.map(course => course.id)).toEqual([...COURSE_IDS]);
        for (const course of COURSE_IDS) {
            expect(pythonApp.courseLevels(pythonApp.courses.find(c => c.id === course)!).map(entry => entry.level.id)).toEqual(
                COURSE_LEVELS[course].map(level => level.id),
            );
        }
        expect(ALL_LEVELS.length).toBe(COURSE_IDS.reduce((sum, id) => sum + COURSE_LEVELS[id].length, 0));
    });

    it("has an exam for every course", () => {
        for (const course of COURSE_IDS) {
            expect(COURSE_EXAMS[course].length).toBeGreaterThan(0);
            expect(passPercent(course)).toBe(70);
        }
    });
});

describe("translations", () => {
    it("have the same keys in English and German, and no empty text", () => {
        expect(Object.keys(de).sort()).toEqual(Object.keys(en).sort());
        for (const [key, value] of Object.entries(en)) expect(value.trim(), `en ${key}`).not.toBe("");
        for (const [key, value] of Object.entries(de)) expect(value.trim(), `de ${key}`).not.toBe("");
    });

    it("use the same {placeholders} in both languages", () => {
        const holes = (text: string) => [...text.matchAll(/\{(\w+)\}/g)].map(match => match[1]).sort();
        for (const key of Object.keys(en) as (keyof typeof en)[]) expect(holes(de[key]), key).toEqual(holes(en[key]));
    });
});

describe("exam scoring", () => {
    const task = { points: 20 };
    const grade = (passedCount: number, total: number, ruleOk = true) =>
        ({ passed: passedCount === total, passedCount, total, tests: [], rules: [{ passed: ruleOk }] }) as never;

    it("pays a task in proportion to the tests it passed", () => {
        expect(taskScore(task, grade(3, 4))).toBe(15);
        expect(taskScore(task, grade(4, 4))).toBe(20);
        expect(taskScore(task, undefined)).toBe(0);
    });

    it("pays nothing when a required construct is missing", () => {
        expect(taskScore(task, grade(4, 4, false))).toBe(0);
    });

    it("turns the best grades into a percentage of the exam", () => {
        const tasks = [{ id: "a", points: 40 }, { id: "b", points: 60 }] as never;
        expect(examPercent(tasks, { a: grade(2, 2), b: grade(1, 2) })).toBe(70);
        expect(examPercent(tasks, {})).toBe(0);
    });
});

describe("certificates", () => {
    it("get the same id for the same name, course and day, and another for another course", () => {
        const id = certificateId("Ada Lovelace", "pro", "2026-12-07");
        expect(id).toBe(certificateId(" ada lovelace ", "pro", "2026-12-07"));
        expect(id).not.toBe(certificateId("Ada Lovelace", "advanced", "2026-12-07"));
        expect(id).toMatch(/^PY-[0-9A-Z]{7}$/);
    });
});

describe("the account extras", () => {
    beforeEach(() => {
        localStorage.clear();
    });

    it("name the three exam courses and no shop or arcade", () => {
        expect(PYTHON_EXTRAS_APP).toEqual({ id: "python", courses: ["beginner", "advanced", "pro"], shopItems: [], arcadeGames: [] });
    });

    it("read the best exam result as passed or not, and take a better one in without ever lowering", () => {
        progressStore.recordExam("beginner", 80);
        progressStore.recordExam("advanced", 40);
        const extras = pythonExtrasSource.read();
        expect(extras.exams.beginner).toMatchObject({ passed: true, bestSolved: 80, total: 100 });
        expect(extras.exams.advanced).toMatchObject({ passed: false, bestSolved: 40 });

        pythonExtrasSource.write({
            ...extras,
            exams: {
                beginner: { ...extras.exams.beginner!, bestSolved: 60 },
                advanced: { ...extras.exams.advanced!, bestSolved: 90, passed: true },
            },
        });
        expect(progressStore.read().exams?.beginner?.percent).toBe(80);
        expect(progressStore.read().exams?.advanced?.percent).toBe(90);
    });
});

describe("level text", () => {
    it("is split into paragraphs, lists and code blocks", () => {
        const blocks = parseBlocks("First **line**.\n\n- one\n- two\n\n```python\nprint(1)\n```");
        expect(blocks.map(block => block.kind)).toEqual(["paragraph", "list", "code"]);
    });

    it("never turns text into HTML", () => {
        const { container } = render(<RichText text={'Use `print("<b>x</b>")` here <img src=x onerror=alert(1)>'} />);
        expect(container.querySelector("img")).toBeNull();
        expect(container.querySelector("b")).toBeNull();
        expect(screen.getByText(/print\("<b>x<\/b>"\)/)).toBeInTheDocument();
    });
});
