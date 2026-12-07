import { describe, expect, it } from "vitest";

import { gradeSubmission, normalizeOutput } from "../src/grade";
import { createNodeRunner } from "../src/node";
import type { Gradable } from "../src/types";

const run = createNodeRunner();

describe("running Python", () => {
    it("captures print output and prompts", async () => {
        const outcome = await run({ code: 'name = input("Name? ")\nprint("Hi", name)', stdin: ["Ada"] });
        expect(outcome.ok).toBe(true);
        expect(outcome.stdout).toBe("Name? Hi Ada\n");
    });

    it("evaluates a call after the code and returns its repr", async () => {
        const outcome = await run({ code: "def double(n):\n    return n * 2", call: "double(4)" });
        expect(outcome.result).toBe("8");
    });

    it("runs setup code first, in the same namespace", async () => {
        const outcome = await run({ setup: "items = [3, 1, 2]", code: "print(sorted(items))" });
        expect(outcome.stdout).toBe("[1, 2, 3]\n");
    });

    it("reports an error with its type and the line in the learner's code", async () => {
        const outcome = await run({ code: "x = 1\nprint(y)" });
        expect(outcome.ok).toBe(false);
        expect(outcome.error).toMatchObject({ type: "NameError", line: 2 });
    });

    it("reports a syntax error with its line", async () => {
        const outcome = await run({ code: "print('a')\nif True print('b')" });
        expect(outcome.error).toMatchObject({ type: "SyntaxError", line: 2 });
    });

    it("raises EOFError when input() has nothing left, like a closed pipe", async () => {
        const outcome = await run({ code: "input()\ninput()", stdin: ["one"] });
        expect(outcome.error?.type).toBe("EOFError");
    });

    it("starts every run from a clean namespace", async () => {
        await run({ code: "leaked = 1" });
        const outcome = await run({ code: "print('leaked' in dir())" });
        expect(outcome.stdout).toBe("False\n");
    });

    it("stops a program that prints without end", async () => {
        const outcome = await run({ code: "while True:\n    print('x' * 100)" });
        expect(outcome.truncated).toBe(true);
        expect(outcome.stdout.length).toBeLessThanOrEqual(20_000);
    });

    it("treats sys.exit as a normal end", async () => {
        const outcome = await run({ code: "import sys\nprint('a')\nsys.exit(0)\nprint('b')" });
        expect(outcome.ok).toBe(true);
        expect(outcome.stdout).toBe("a\n");
    });

    it("seeds random, so a program's output is repeatable", async () => {
        const a = await run({ code: "import random\nprint(random.randint(1, 1000))" });
        const b = await run({ code: "import random\nprint(random.randint(1, 1000))" });
        expect(a.stdout).toBe(b.stdout);
    });
});

describe("grading", () => {
    const level: Gradable = {
        solution: "n = int(input())\nprint(n * 2)",
        tests: [{ stdin: ["4"] }, { stdin: ["21"], hidden: true }, { stdin: ["-3"], hidden: true }],
    };

    it("passes a correct program", async () => {
        const grade = await gradeSubmission(run, level, "n = int(input())\nprint(n + n)");
        expect(grade.passed).toBe(true);
        expect(grade.passedCount).toBe(3);
    });

    it("fails a program that only fits the visible test", async () => {
        const grade = await gradeSubmission(run, level, "input()\nprint(8)");
        expect(grade.passed).toBe(false);
        expect(grade.tests.map(test => test.passed)).toEqual([true, false, false]);
        expect(grade.tests[1]?.hidden).toBe(true);
    });

    it("compares the repr of a call when the test has one", async () => {
        const grade = await gradeSubmission(
            run,
            { solution: "def f(x):\n    return [x]", tests: [{ call: "f(1)" }, { call: "f('a')", hidden: true }] },
            "def f(x):\n    return [x, x]",
        );
        expect(grade.tests.map(test => test.passed)).toEqual([false, false]);
    });

    it("ignores trailing spaces and blank lines in the output", async () => {
        expect(normalizeOutput("a  \r\nb\n\n\n")).toBe("a\nb");
        const grade = await gradeSubmission(run, { solution: "print('a')", tests: [{}] }, "print('a   ')\nprint()");
        expect(grade.passed).toBe(true);
    });

    it("checks source rules before the tests", async () => {
        const grade = await gradeSubmission(
            run,
            {
                solution: "for i in range(2):\n    print(i)",
                tests: [{}],
                rules: [{ pattern: "\\bfor\\b", message: { en: "Use a for loop.", de: "Nutze eine for-Schleife." } }],
            },
            "print(0)\nprint(1)",
        );
        expect(grade.passed).toBe(false);
        expect(grade.rules[0]?.passed).toBe(false);
        expect(grade.tests.every(test => test.passed)).toBe(true);
    });

    it("throws a clear error when the reference solution itself fails", async () => {
        await expect(gradeSubmission(run, { solution: "1/0", tests: [{}] }, "print(1)")).rejects.toThrow(/reference solution failed: ZeroDivisionError/);
    });
});
