/**
 * How learners say what a rubric looks for, in one language: per statement a list of regular
 * expressions, one of which has to match. Each language has its own file; `../rubrics.ts` puts them
 * together with the English and German ones, and a text may make its statement in any of the seven.
 *
 * Patterns read the folded text (`normalize` in `lib/rubric.ts`): lowercase, no accents (é→e, ñ→n,
 * ş→s, ı→i), digits 0-9, one form for every Persian and Devanagari letter, no zero-width joints, and
 * a danda is a full stop. Persian and Hindi patterns are folded the same way, so they can be written
 * as the words are written; ` ?` stands where a zero-width joint or a space may be. `\b` and `\w`
 * know the letters of the script.
 */
type Statements<Name extends string> = Readonly<Record<Name, readonly string[]>>;

export interface RubricPatterns {
    summary: Statements<
        | "purpose"
        | "audience"
        | "input"
        | "format"
        | "length"
        | "grounding"
        /** The opposite of `grounding`: permission to invent. */
        | "inventing"
    >;
    bug: Statements<
        | "environment"
        | "error"
        /** The word for the code, and where it is: `code` needs both. */
        | "codeWord"
        | "codePlace"
        | "expected"
        | "output"
        | "scope"
    >;
    plan: Statements<
        | "goal"
        | "scope"
        | "constraints"
        /** `verify` needs a measurement and a test. */
        | "measure"
        | "tests"
        | "noVerify"
        | "planFirst"
        | "noPlan"
        | "smallSteps"
        | "oneCommit"
    >;
    brief: Statements<
        | "goal"
        | "context"
        /** `scope` needs a limit and what it limits. */
        | "limit"
        | "limited"
        | "constraints"
        /** The opposite of `constraints`: permission to weaken the tests. */
        | "weakenTests"
        | "report"
        /** `report` needs two different things the report holds: one pattern for each thing. */
        | "reportParts"
        /** `done` needs a finish and the command that shows it. */
        | "done"
        | "command"
    >;
    browser: Statements<
        | "tool"
        | "target"
        /**
         * One pattern for each kind of step; `steps` needs two different ones. The last two are inputs to try:
         * a valid one ("sign up with ..."), and a wrong one (empty, too short, without @).
         */
        | "steps"
        | "expect"
        | "safety"
        | "report"
    >;
}

/** Up to `n` characters inside one sentence or line. */
export const near = (n: number) => `[^.\\n]{0,${n}}`;
