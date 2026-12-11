import type {
    Gradable,
    GradeOutcome,
    PythonRunner,
    PythonTest,
    RuleResult,
    RunOutcome,
    RunRequest,
    SourceRule,
    TestResult,
} from "./types";

/**
 * Grading a submission: the reference solution defines what is right.
 *
 * Every test is run twice, once with the reference solution and once with the learner's code, on the
 * same inputs, and the two are compared: printed output when the test has no `call`, the `repr` of
 * the called expression when it has one. The learner's answer therefore never has to match a
 * hand-written expected value, only what the solution really does, and the tests can feed any inputs
 * (including hidden ones) without anyone maintaining a second list of answers.
 */

/** Trailing whitespace on a line and blank lines at the end do not count; everything else does. */
export function normalizeOutput(text: string): string {
    return text
        .replace(/\r\n?/g, "\n")
        .split("\n")
        .map(line => line.replace(/[ \t]+$/, ""))
        .join("\n")
        .replace(/\n+$/, "");
}

export function requestFor(code: string, test: PythonTest): RunRequest {
    return { code, stdin: test.stdin, setup: test.setup, call: test.call };
}

/**
 * What a run is compared by: the called expression's repr, or else what the program printed.
 * `input()` prompts are not part of it, so asking "Your name? " never fails a test.
 */
export function observed(test: PythonTest, outcome: RunOutcome): string {
    if (test.call !== undefined) return outcome.result ?? "";
    return normalizeOutput(outcome.output ?? outcome.stdout);
}

/**
 * The code with every comment removed (line breaks stay, so line-anchored patterns still work).
 * Source rules are matched against this: a starter's "# use a while loop" must not satisfy a rule
 * that asks for `while`, and a learner's "# no max() here" must not break one that forbids it.
 * Strings are left alone, a `#` inside one included.
 */
export function stripComments(code: string): string {
    let result = "";
    let index = 0;
    while (index < code.length) {
        const char = code[index]!;
        if (char === "#") {
            while (index < code.length && code[index] !== "\n") index += 1;
            continue;
        }
        if (char === '"' || char === "'") {
            const quote = code.startsWith(char.repeat(3), index) ? char.repeat(3) : char;
            let end = index + quote.length;
            while (end < code.length && !code.startsWith(quote, end)) {
                // An unterminated one-line string ends with its line: what follows is code again.
                if (quote.length === 1 && code[end] === "\n") break;
                end += code[end] === "\\" ? 2 : 1;
            }
            end = Math.min(code.startsWith(quote, end) ? end + quote.length : end, code.length);
            result += code.slice(index, end);
            index = end;
            continue;
        }
        result += char;
        index += 1;
    }
    return result;
}

export function checkRule(rule: SourceRule, code: string): RuleResult {
    const found = new RegExp(rule.pattern, rule.flags ?? "m").test(stripComments(code));
    return { rule, passed: (rule.mode ?? "require") === "require" ? found : !found };
}

/** Thrown by the grader when Python could not be started at all: nothing was graded, try again later. */
export class PythonUnavailableError extends Error {
    constructor() {
        super("Python could not be loaded.");
        this.name = "PythonUnavailableError";
    }
}

/** Runs the reference solution on a test; a reference that fails is a content bug, reported as such. */
export async function expectedFor(run: PythonRunner, solution: string, test: PythonTest): Promise<string> {
    const outcome = await run(requestFor(solution, test));
    if (outcome.unavailable) throw new PythonUnavailableError();
    if (!outcome.ok) {
        const reason = outcome.error ? `${outcome.error.type}: ${outcome.error.message}` : "no result";
        throw new Error(`The reference solution failed: ${reason}`);
    }
    return observed(test, outcome);
}

export interface GradeOptions {
    /** Remembers the reference solution's answers between calls (a level graded again after a failed try). */
    expectedCache?: Map<string, string>;
    /** Called as each test finishes, for a progress indicator. */
    onTest?: (result: TestResult) => void;
}

/**
 * Grades `code` against a level. Tests run in order; if the engine reports a timeout (it had to
 * restart), the remaining tests are not started: they would only wait for the same endless loop.
 */
export async function gradeSubmission(
    run: PythonRunner,
    level: Gradable,
    code: string,
    options: GradeOptions = {},
): Promise<GradeOutcome> {
    const rules = (level.rules ?? []).map(rule => checkRule(rule, code));
    const tests: TestResult[] = [];
    let stopped = false;

    for (const [index, test] of level.tests.entries()) {
        const hidden = Boolean(test.hidden);
        if (stopped) {
            const skipped: TestResult = {
                index,
                hidden,
                passed: false,
                expected: "",
                actual: "",
                timedOut: true,
                skipped: true,
            };
            tests.push(skipped);
            options.onTest?.(skipped);
            continue;
        }

        const cacheKey = JSON.stringify([level.solution, test.stdin ?? [], test.setup ?? "", test.call ?? ""]);
        let expected = options.expectedCache?.get(cacheKey);
        if (expected === undefined) {
            expected = await expectedFor(run, level.solution, test);
            options.expectedCache?.set(cacheKey, expected);
        }

        const outcome = await run(requestFor(code, test));
        if (outcome.unavailable) throw new PythonUnavailableError();
        const actual = observed(test, outcome);
        const result: TestResult = {
            index,
            hidden,
            passed: outcome.ok && actual === expected,
            expected,
            actual,
            error: outcome.error,
            timedOut: outcome.timedOut,
            truncated: outcome.truncated,
        };
        if (outcome.timedOut) stopped = true;
        tests.push(result);
        options.onTest?.(result);
    }

    const passedCount = tests.filter(test => test.passed).length;
    return {
        passed: rules.every(rule => rule.passed) && passedCount === tests.length,
        rules,
        tests,
        passedCount,
        total: tests.length,
    };
}
