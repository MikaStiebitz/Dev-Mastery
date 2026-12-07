/**
 * The shapes shared by the browser engine, the Node engine and the grader.
 *
 * A run is one program in a fresh namespace: the code, what `input()` is fed, optionally set-up
 * code before it and an expression evaluated after it. Nothing carries over from one run to the
 * next, so a learner's earlier attempts can never change a later result.
 */

export interface RunRequest {
    /** The learner's program (or a reference solution). */
    code: string;
    /** Lines `input()` returns, in order. Reading past the end raises EOFError, like a closed pipe. */
    stdin?: readonly string[];
    /** Python run in the same namespace before `code`: data a task hands over. Errors here are ours, not the learner's. */
    setup?: string;
    /** An expression evaluated after `code` ran; its `repr` comes back as `result`. */
    call?: string;
}

export interface PythonError {
    /** The exception's class name, e.g. "NameError". */
    type: string;
    message: string;
    /** The line of the learner's code the error points to, from 1, when there is one. */
    line: number | null;
}

export interface RunOutcome {
    ok: boolean;
    /** Everything printed (and every `input()` prompt), capped at the engine's output limit. */
    stdout: string;
    /** `repr` of the `call` expression, when the request had one and the run got that far. */
    result?: string;
    error?: PythonError;
    /** Output hit the cap and the program was stopped. */
    truncated?: boolean;
    /** The engine had to kill the worker: an endless loop, or a program that never came back. */
    timedOut?: boolean;
    ms: number;
}

/** What the grader needs from an engine: the browser's worker engine and the Node engine both are one. */
export type PythonRunner = (request: RunRequest) => Promise<RunOutcome>;

/** One check of a level: inputs, and what the reference solution makes of them. */
export interface PythonTest {
    /** Lines for `input()`. */
    stdin?: readonly string[];
    /** Python that runs before the learner's code (data handed to the program). */
    setup?: string;
    /**
     * An expression that runs after the learner's code, e.g. `double(4)`. Its `repr` is compared
     * with the reference solution's. Without it the printed output is compared.
     */
    call?: string;
    /** Hidden tests only report passed or failed: what they feed in and expect is not shown. */
    hidden?: boolean;
}

/** The part of a level the grader reads. */
export interface Gradable {
    solution: string;
    tests: readonly PythonTest[];
    /** Source checks run before the tests: a pattern the code must (or must not) contain. */
    rules?: readonly SourceRule[];
}

export interface SourceRule {
    /** A regular expression source, matched against the code with comments and strings left in. */
    pattern: string;
    /** `require` (default): the code must match. `forbid`: it must not. */
    mode?: "require" | "forbid";
    flags?: string;
    message: { en: string; de: string };
}

export interface TestResult {
    index: number;
    hidden: boolean;
    passed: boolean;
    /** What the reference solution produced (output or `repr`). Only meant to be shown for visible tests. */
    expected: string;
    /** What the learner's code produced. */
    actual: string;
    /** The error, when the learner's code raised one or never finished. */
    error?: PythonError;
    timedOut?: boolean;
    truncated?: boolean;
}

export interface RuleResult {
    rule: SourceRule;
    passed: boolean;
}

export interface GradeOutcome {
    /** Every rule is met and every test passed. */
    passed: boolean;
    rules: readonly RuleResult[];
    tests: readonly TestResult[];
    /** Tests passed out of tests run: what the exam turns into points. */
    passedCount: number;
    total: number;
}
