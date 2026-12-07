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

/** What a run is compared by: the called expression's repr, or else the printed output. */
export function observed(test: PythonTest, outcome: RunOutcome): string {
    if (test.call !== undefined) return outcome.result ?? "";
    return normalizeOutput(outcome.stdout);
}

export function checkRule(rule: SourceRule, code: string): RuleResult {
    const found = new RegExp(rule.pattern, rule.flags ?? "m").test(code);
    return { rule, passed: (rule.mode ?? "require") === "require" ? found : !found };
}

/** Runs the reference solution on a test; a reference that fails is a content bug, reported as such. */
export async function expectedFor(run: PythonRunner, solution: string, test: PythonTest): Promise<string> {
    const outcome = await run(requestFor(solution, test));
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
            const skipped: TestResult = { index, hidden, passed: false, expected: "", actual: "", timedOut: true };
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
