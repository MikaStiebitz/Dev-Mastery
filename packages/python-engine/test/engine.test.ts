import { beforeAll, describe, expect, it } from "vitest";

import { gradeSubmission, normalizeOutput, PythonUnavailableError, stripComments } from "../src/grade";
import { createNodeRunner, loadPython } from "../src/node";
import type { Gradable } from "../src/types";

const run = createNodeRunner();

// Pyodide takes a few seconds to start, longer on a busy machine: that is not any one test's time.
beforeAll(async () => {
    await loadPython();
}, 120_000);

describe("running Python", () => {
    it("shows prompts and the typed line like a terminal, and keeps them out of the graded output", async () => {
        const outcome = await run({ code: 'name = input("Name? ")\nprint("Hi", name)', stdin: ["Ada"] });
        expect(outcome.ok).toBe(true);
        expect(outcome.stdout).toBe("Name? Ada\nHi Ada\n");
        expect(outcome.output).toBe("Hi Ada\n");
    });

    it("does not echo input that had no prompt", async () => {
        const outcome = await run({ code: "a = input()\nb = input('')\nprint(a + b)", stdin: ["x", "y"] });
        expect(outcome.stdout).toBe("xy\n");
        expect(outcome.output).toBe("xy\n");
    });

    it("returns input lines without the line break, blank lines included", async () => {
        const outcome = await run({ code: "print([input(), input(), input()])", stdin: [" a ", "", "b"] });
        expect(outcome.stdout).toBe("[' a ', '', 'b']\n");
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

    it("lists the calls that led to an error, outermost first", async () => {
        const outcome = await run({ code: "def f(x):\n    return 1 / x\n\ndef g():\n    return f(0)\n\ng()" });
        expect(outcome.error).toMatchObject({ type: "ZeroDivisionError", line: 2 });
        expect(outcome.error?.trace).toEqual([
            { line: 7, name: "" },
            { line: 5, name: "g" },
            { line: 2, name: "f" },
        ]);
    });

    it("gives no call list for an error at the top level", async () => {
        const outcome = await run({ code: "x = 1\nprint(y)" });
        expect(outcome.error?.trace).toBeUndefined();
    });

    it("folds endless recursion into one counted step", async () => {
        const outcome = await run({ code: "def f(n):\n    return f(n + 1)\n\nf(0)" });
        expect(outcome.error?.type).toBe("RecursionError");
        const trace = outcome.error?.trace ?? [];
        expect(trace.length).toBeLessThanOrEqual(3);
        expect(trace[0]).toEqual({ line: 4, name: "" });
        expect(trace[1]).toMatchObject({ line: 2, name: "f" });
        expect(trace[1]?.count).toBeGreaterThan(50);
    });

    it("keeps the line numbers of the learner's code when set-up code runs first", async () => {
        const outcome = await run({ setup: "a = 1\nb = 2\nc = 3", code: "print(a)\nprint(missing)" });
        expect(outcome.error).toMatchObject({ type: "NameError", line: 2 });
    });

    it("points an error raised by the tested call at the learner's line", async () => {
        const outcome = await run({ code: "def half(n):\n    return n / 0", call: "half(4)" });
        expect(outcome.error).toMatchObject({ type: "ZeroDivisionError", line: 2 });
    });

    it("runs the program as the __main__ module, like a file", async () => {
        const outcome = await run({
            code: [
                "import pickle, sys",
                "class Point:",
                "    def __init__(self, x):",
                "        self.x = x",
                "def main():",
                "    copy = pickle.loads(pickle.dumps(Point(3)))",
                "    print(copy.x, __name__, sys.modules['__main__'].Point is Point)",
                'if __name__ == "__main__":',
                "    main()",
            ].join("\n"),
        });
        expect(outcome.error).toBeUndefined();
        expect(outcome.stdout).toBe("3 __main__ True\n");
    });

    it("puts builtins back after a run that overwrote them", async () => {
        const broken = await run({
            code: "import builtins, sys\nbuiltins.print = lambda *a, **k: None\nbuiltins.extra = 1\nsys.setrecursionlimit(50)\nprint('lost')",
        });
        expect(broken.stdout).toBe("");
        const next = await run({
            code: "import builtins, sys\nprint(hasattr(builtins, 'extra'), sys.getrecursionlimit() > 50)",
        });
        expect(next.stdout).toBe("False True\n");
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

describe("asyncio and unittest, which this Python has no operating system for", () => {
    const sleepy = [
        "import asyncio",
        "",
        "async def job(name, seconds):",
        "    await asyncio.sleep(seconds)",
        '    print(name, "done")',
        "    return name",
        "",
    ].join("\n");

    it("runs a coroutine with asyncio.run", async () => {
        const outcome = await run({ code: `${sleepy}print(asyncio.run(job("a", 1)))` });
        expect(outcome.error).toBeUndefined();
        expect(outcome.output).toBe("a done\na\n");
    });

    it("skips the waiting but keeps the order and the loop's clock", async () => {
        const code = `${sleepy}
async def main():
    loop = asyncio.get_running_loop()
    start = loop.time()
    one_by_one = [await job("slow", 30), await job("fast", 10)]
    middle = loop.time()
    together = await asyncio.gather(job("slow", 30), job("fast", 10))
    print(one_by_one, together, middle - start, loop.time() - middle)

asyncio.run(main())`;
        const outcome = await run({ code });
        expect(outcome.output).toBe(
            "slow done\nfast done\nfast done\nslow done\n['slow', 'fast'] ['slow', 'fast'] 40.0 30.0\n",
        );
        expect(outcome.ms).toBeLessThan(5000);
    });

    it("lets time.sleep block the loop, as it does outside this app", async () => {
        const code = `import asyncio, time

async def block():
    time.sleep(2)

async def main():
    loop = asyncio.get_running_loop()
    start = loop.time()
    await asyncio.gather(block(), block())
    print(loop.time() - start)

asyncio.run(main())`;
        expect((await run({ code })).output).toBe("4.0\n");
    });

    it("has TaskGroup, wait_for with its timeout, queues and the older event loop calls", async () => {
        const code = `${sleepy}
async def main():
    async with asyncio.TaskGroup() as group:
        first = group.create_task(job("b", 2))
        second = group.create_task(job("a", 1))
    try:
        await asyncio.wait_for(job("never", 100), timeout=5)
    except TimeoutError:
        print("timeout")
    queue = asyncio.Queue()
    await queue.put(first.result() + second.result())
    print(await queue.get())

asyncio.run(main())
print(asyncio.new_event_loop().run_until_complete(job("old", 1)))`;
        const outcome = await run({ code });
        expect(outcome.error).toBeUndefined();
        expect(outcome.output).toBe("a done\nb done\ntimeout\nba\nold done\nold\n");
    });

    it("reports a program that waits for something that can never happen instead of hanging", async () => {
        const code = "import asyncio\n\nasync def main():\n    await asyncio.Event().wait()\n\nasyncio.run(main())";
        const outcome = await run({ code });
        expect(outcome.error?.type).toBe("RuntimeError");
        expect(outcome.error?.message).toMatch(/never happen/);
    });

    it("has no event loop running outside asyncio.run, and starts each run at time zero", async () => {
        const code = `import asyncio
try:
    asyncio.get_running_loop()
except RuntimeError:
    print("no loop")

async def main():
    await asyncio.sleep(5)
    print(asyncio.get_running_loop().time())

asyncio.run(main())`;
        expect((await run({ code })).output).toBe("no loop\n5.0\n");
        expect((await run({ code })).output).toBe("no loop\n5.0\n");
    });

    it("evaluates a call that uses the event loop", async () => {
        const outcome = await run({ code: sleepy, call: 'asyncio.run(job("z", 1))' });
        expect(outcome.result).toBe("'z'");
    });

    it("runs unittest, async test cases included", async () => {
        const code = `import asyncio, unittest

class Sums(unittest.TestCase):
    def test_sum(self):
        self.assertEqual(sum([1, 2]), 3)

class Later(unittest.IsolatedAsyncioTestCase):
    async def test_later(self):
        await asyncio.sleep(1)
        self.assertTrue(False)

result = unittest.main(exit=False).result
print(result.testsRun, len(result.failures), len(result.errors))`;
        const outcome = await run({ code });
        expect(outcome.output).toContain("Ran 2 tests");
        expect(outcome.output?.endsWith("2 1 0\n")).toBe(true);
    });

    it("still evaluates the call when the program ends itself, as unittest.main() does", async () => {
        const code = `import unittest

def double(n):
    return n * 2

class Doubling(unittest.TestCase):
    def test_two(self):
        self.assertEqual(double(2), 4)

if __name__ == "__main__":
    unittest.main()`;
        const outcome = await run({ code, call: "double(5)" });
        expect(outcome.ok).toBe(true);
        expect(outcome.result).toBe("10");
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

    it("passes a program that asks with a prompt where the solution asks without one", async () => {
        const grade = await gradeSubmission(run, level, 'n = int(input("A number, please: "))\nprint(n * 2)');
        expect(grade.passed).toBe(true);
        expect(grade.tests[0]?.actual).toBe("8");
    });

    it("does not accept an answer smuggled into a prompt", async () => {
        const grade = await gradeSubmission(
            run,
            { solution: "input()\nprint(8)", tests: [{ stdin: ["4"] }] },
            'input("8")',
        );
        expect(grade.passed).toBe(false);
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

    it("does not let a comment satisfy or break a source rule", async () => {
        const loop: Gradable = {
            solution: "n = 2\nwhile n > 0:\n    print(n)\n    n -= 1",
            tests: [{}],
            rules: [
                { pattern: "\\bwhile\\b", message: { en: "Use while.", de: "Nutze while." } },
                { pattern: "\\bmax\\s*\\(", mode: "forbid", message: { en: "No max().", de: "Kein max()." } },
            ],
        };
        const commentOnly = await gradeSubmission(run, loop, "# with a while loop\nfor n in (2, 1):\n    print(n)");
        expect(commentOnly.rules.map(rule => rule.passed)).toEqual([false, true]);
        const honest = await gradeSubmission(
            run,
            loop,
            "n = 2  # no max() needed\nwhile n > 0:\n    print(n)\n    n -= 1",
        );
        expect(honest.passed).toBe(true);
    });

    it("strips comments but never touches strings", () => {
        expect(stripComments("x = 1  # one\ny = 2")).toBe("x = 1  \ny = 2");
        expect(stripComments("print('# not a comment')  # but this is")).toBe("print('# not a comment')  ");
        expect(stripComments('s = """a # b\n# c"""\n# gone')).toBe('s = """a # b\n# c"""\n');
        expect(stripComments('print("it\\"s # here") # x')).toBe('print("it\\"s # here") ');
        expect(stripComments("a = 'open\nb = 2 # c")).toBe("a = 'open\nb = 2 ");
    });

    it("says that Python is unavailable instead of blaming the reference solution", async () => {
        const offline = async () => ({ ok: false, stdout: "", unavailable: true, ms: 0 });
        await expect(gradeSubmission(offline, level, "print(1)")).rejects.toThrow(PythonUnavailableError);
    });

    it("throws a clear error when the reference solution itself fails", async () => {
        await expect(gradeSubmission(run, { solution: "1/0", tests: [{}] }, "print(1)")).rejects.toThrow(
            /reference solution failed: ZeroDivisionError/,
        );
    });
});
