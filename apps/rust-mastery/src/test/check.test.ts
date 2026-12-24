import { describe, expect, it } from "vitest";

import type { ArrangeTask, BlankTask, ChoiceTask, FixTask, LinesTask } from "~/content/types";
import {
    acceptedOrders,
    applyFix,
    emptyAnswer,
    fillBlanks,
    gradeTask,
    isAnswered,
    isAttempted,
    normalizeAnswer,
    sameSet,
    solutionAnswer,
    solvedProgram,
    wrongBlanks,
} from "~/lib/check";

const base = {
    id: "t",
    prompt: { en: "p", de: "p" },
    hint: { en: "h", de: "h" },
    explain: { en: "e", de: "e" },
};

const choice: ChoiceTask = {
    ...base,
    kind: "choice",
    variant: "concept",
    options: [
        { label: "a", why: { en: "no", de: "nein" } },
        { label: "b", correct: true },
    ],
};
const lines: LinesTask = {
    ...base,
    kind: "lines",
    code: "a\nb\nc\nd",
    answer: [2, 4],
    error: "error: x",
    wrong: { 3: { en: "three is fine", de: "drei passt" } },
};
const fix: FixTask = {
    ...base,
    kind: "fix",
    code: "fn main() {\n    let x = 1;\n    x = 2;\n}",
    error: "error[E0384]: x",
    target: [2, 3],
    options: [
        { code: "    let x = 1;\n    x = 2;", message: "error[E0384]: still" },
        { code: "    let mut x = 1;\n    x = 2;", ok: true },
        { code: "" },
    ],
};
const arrange: ArrangeTask = {
    ...base,
    kind: "arrange",
    lines: ["fn main() {", "    let a = 1;", "    let b = a;", "}"],
    start: [2, 0, 3, 1],
    accept: [[0, 2, 1, 3]],
};
const blank: BlankTask = {
    ...base,
    kind: "blank",
    code: "let __1__ x: __2__ = 1;",
    blanks: [{ accept: ["mut"] }, { accept: ["i32", "u32"], choices: ["i32", "u32", "f64"] }],
    wrong: { f64: { en: "a float", de: "eine Kommazahl" } },
};

describe("gradeTask", () => {
    it("grades a choice and explains a wrong one", () => {
        expect(gradeTask(choice, { kind: "choice", index: 1 })).toEqual({ correct: true });
        expect(gradeTask(choice, { kind: "choice", index: 0 })).toMatchObject({ correct: false, why: { en: "no" } });
        expect(gradeTask(choice, { kind: "choice", index: -1 }).correct).toBe(false);
    });

    it("needs exactly the right lines", () => {
        expect(gradeTask(lines, { kind: "lines", lines: [4, 2] }).correct).toBe(true);
        expect(gradeTask(lines, { kind: "lines", lines: [2] }).correct).toBe(false);
        expect(gradeTask(lines, { kind: "lines", lines: [2, 3, 4] }).correct).toBe(false);
        expect(sameSet([1, 1], [1, 2])).toBe(false);
    });

    it("applies a fix and returns the compiler message of a wrong one", () => {
        const wrong = gradeTask(fix, { kind: "fix", index: 0 });
        expect(wrong).toMatchObject({ correct: false, message: "error[E0384]: still" });
        const right = gradeTask(fix, { kind: "fix", index: 1 });
        expect(right.correct).toBe(true);
        expect(right.patched).toBe("fn main() {\n    let mut x = 1;\n    x = 2;\n}");
        expect(applyFix(fix.code, fix.target, "")).toBe("fn main() {\n}");
    });

    it("accepts every listed order of an arrange task and no other", () => {
        expect(acceptedOrders(arrange)).toEqual([
            [0, 1, 2, 3],
            [0, 2, 1, 3],
        ]);
        expect(gradeTask(arrange, { kind: "arrange", order: [0, 1, 2, 3] }).correct).toBe(true);
        expect(gradeTask(arrange, { kind: "arrange", order: [0, 2, 1, 3] }).correct).toBe(true);
        expect(gradeTask(arrange, { kind: "arrange", order: [...arrange.start] }).correct).toBe(false);
    });

    it("compares blanks ignoring spaces and finds the wrong ones", () => {
        expect(gradeTask(blank, { kind: "blank", values: ["mut", "u32"] }).correct).toBe(true);
        expect(gradeTask(blank, { kind: "blank", values: [" mut ", " i32"] }).correct).toBe(true);
        expect(gradeTask(blank, { kind: "blank", values: ["let", "i32"] }).correct).toBe(false);
        expect(wrongBlanks(blank, ["mut", "f64"])).toEqual([1]);
        expect(normalizeAnswer(" Vec< i32 > ")).toBe("Vec<i32>");
        expect(normalizeAnswer("Result<u32, ()>")).toBe(normalizeAnswer("Result< u32 ,() >"));
    });

    it("reads what a Persian or Hindi keyboard types, and drops the invisible marks of a copied word", () => {
        expect(normalizeAnswer("[i32؛ ۳]")).toBe("[i32;3]");
        expect(normalizeAnswer("(١، २)")).toBe("(1,2)");
        expect(normalizeAnswer("−۱")).toBe("-1");
        expect(normalizeAnswer("\u2066i32\u2069\u200c")).toBe("i32");
        expect(gradeTask(blank, { kind: "blank", values: ["mut", "f۶۴"] }).why).toMatchObject({ en: "a float" });
    });

    it("keeps two words apart: only spaces around punctuation are ignored", () => {
        expect(normalizeAnswer("while  let")).toBe("while let");
        expect(normalizeAnswer("whilelet")).not.toBe(normalizeAnswer("while let"));
        expect(gradeTask(blank, { kind: "blank", values: ["m ut", "i32"] }).correct).toBe(false);
    });

    it("says which lines of a wrong pick are fine, and why when the level has a note", () => {
        expect(gradeTask(lines, { kind: "lines", lines: [2, 3, 1] })).toEqual({
            correct: false,
            why: { en: "three is fine", de: "drei passt" },
            detail: { kind: "lines", fine: [1, 3], missing: 1 },
        });
        expect(gradeTask(lines, { kind: "lines", lines: [2] })).toEqual({
            correct: false,
            why: undefined,
            detail: { kind: "lines", fine: [], missing: 1 },
        });
    });

    it("names the wrong gaps, and why the chosen word does not fit", () => {
        expect(gradeTask(blank, { kind: "blank", values: ["let", "f64"] })).toEqual({
            correct: false,
            why: { en: "a float", de: "eine Kommazahl" },
            detail: { kind: "blank", gaps: [1, 2] },
        });
        expect(gradeTask(blank, { kind: "blank", values: ["let", "i32"] }).detail).toEqual({
            kind: "blank",
            gaps: [1],
        });
    });

    it("says how many lines of a wrong order already stand right, against the closest accepted order", () => {
        expect(gradeTask(arrange, { kind: "arrange", order: [...arrange.start] }).detail).toEqual({
            kind: "arrange",
            settled: 0,
        });
        expect(gradeTask(arrange, { kind: "arrange", order: [0, 1, 3, 2] }).detail).toEqual({
            kind: "arrange",
            settled: 2,
        });
        expect(gradeTask(arrange, { kind: "arrange", order: [0, 2, 3, 1] }).detail).toEqual({
            kind: "arrange",
            settled: 2,
        });
        expect(gradeTask(arrange, { kind: "arrange", order: [0, 3, 1, 2] }).detail).toEqual({
            kind: "arrange",
            settled: 1,
        });
    });

    it("never accepts an answer of the wrong kind", () => {
        expect(gradeTask(choice, { kind: "lines", lines: [1] }).correct).toBe(false);
    });
});

describe("solutionAnswer", () => {
    it("is graded as correct for every kind of task", () => {
        for (const task of [choice, lines, fix, arrange, blank]) {
            expect(gradeTask(task, solutionAnswer(task))).toMatchObject({ correct: true });
        }
    });
});

describe("isAttempted", () => {
    it("counts an arrange task only once a line was moved", () => {
        expect(isAttempted(arrange, emptyAnswer(arrange))).toBe(false);
        expect(isAttempted(arrange, { kind: "arrange", order: [0, 2, 3, 1] })).toBe(true);
        expect(isAttempted(choice, emptyAnswer(choice))).toBe(false);
        expect(isAttempted(choice, { kind: "choice", index: 1 })).toBe(true);
        expect(isAttempted(blank, { kind: "blank", values: ["mut", "i32"] })).toBe(true);
    });
});

describe("answers", () => {
    it("starts empty and is answered once something is chosen", () => {
        expect(isAnswered(choice, emptyAnswer(choice))).toBe(false);
        expect(isAnswered(choice, { kind: "choice", index: 0 })).toBe(true);
        expect(isAnswered(lines, emptyAnswer(lines))).toBe(false);
        expect(isAnswered(fix, emptyAnswer(fix))).toBe(false);
        expect(isAnswered(arrange, emptyAnswer(arrange))).toBe(true);
        expect(emptyAnswer(arrange)).toEqual({ kind: "arrange", order: [2, 0, 3, 1] });
        expect(isAnswered(blank, { kind: "blank", values: ["mut", ""] })).toBe(false);
        expect(isAnswered(blank, { kind: "blank", values: ["mut", "i32"] })).toBe(true);
    });

    it("fills blanks and finds a runnable program for the Playground", () => {
        expect(fillBlanks(blank.code, ["mut", "i32"])).toBe("let mut x: i32 = 1;");
        expect(solvedProgram(arrange)).toBe("fn main() {\n    let a = 1;\n    let b = a;\n}");
        expect(solvedProgram(choice)).toBeNull();
        expect(solvedProgram(fix, { kind: "fix", index: 1 })).toContain("let mut x");
        expect(solvedProgram(lines)).toBeNull();
    });
});
