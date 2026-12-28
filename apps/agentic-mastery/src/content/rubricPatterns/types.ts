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
        /** The opposite of `grounding`: permission or an order to invent. */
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
        /** The opposite of `scope`: an order or permission to change far more than the bug. */
        | "widen"
    >;
    plan: Statements<
        | "goal"
        | "scope"
        | "constraints"
        /** The opposite of `constraints`: an order to delete tests, permission to change anything. */
        | "breaking"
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
        /** The opposite of `scope`: an order or permission to change anything anywhere. */
        | "unlimited"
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
        /** The opposite of `target`: not the local app. */
        | "noTarget"
        /**
         * One pattern for each kind of step; `steps` needs two different ones. The last two are inputs to try:
         * a valid one ("sign up with ..."), and a wrong one (empty, too short, without @).
         */
        | "steps"
        | "expect"
        | "safety"
        /** The opposite of `safety`: production or real data is to be used. */
        | "unsafe"
        | "report"
    >;
}

/** Up to `n` characters inside one sentence or line. */
export const near = (n: number) => `[^.\\n]{0,${n}}`;

/** A character of the same clause: no end of a sentence or line, no comma and no dash. */
export const CLAUSE = "(?:(?![.!?;:](?:\\s|$)|,|\\s[-–—]|[–—])[^\\n])";

/** "Not", "never", "without" in one of the Latin-script languages, or a word that only supposes it. */
const NEGATIONS = [
    "not|never|don.?t|doesn.?t|mustn.?t|shouldn.?t|won.?t|can.?t|cannot|nothing|none|neither|nor|without",
    "avoid\\w*|forbidden|instead of|rather than|stay (?:off|away)|keep (?:off|away)|if|before|unless|whether",
    "nicht|nichts|nie|niemals|kein\\w*|ohne|weder|statt|anstatt|vermeide\\w*|wenn|falls|bevor",
    "nunca|jamas|sin|ni|tampoco|evit\\w*|en vez|en lugar|si|antes|nao|nem|jamais|sem|em vez|ao inves|caso",
].join("|");

const LISTED =
    "delete|remove|skip|disable|change|edit|touch|refactor|rename|rewrite|add|install|invent|guess|assume|speculate|fabricate|open|use|test|visit|run|apague|exclua|remova|pule|desative|borra|elimina|salta|omite|desactiva|quita";

/**
 * The statement, with no negation before it in its clause: how a rule tells "delete the tests" from
 * "never delete the tests". A comma ends the reach of a negation, except around a remark ("never,
 * under any circumstances, ...") and before "or". `also` adds negations of one language: "no" is one
 * in English and Spanish, and means "in the" in Portuguese.
 */
export const unnegated = (statement: string, also?: string) => {
    const negation = also ? `${NEGATIONS}|${also}` : NEGATIONS;
    const reach = [
        `,${CLAUSE}{0,30},`,
        ",(?=\\s*(?:or|nor|oder|noch|ou|o)\\b)",
        // the comma of a list: "never delete, skip or loosen a test", "nao apague, pule nem enfraqueca"
        ",(?=[^.,;\\n]{0,40}\\b(?:nor|nem|ni|noch)\\b)",
        `,(?<=\\b(?:${LISTED}),)`,
        `(?!\\b(?:but|sondern|aber|sino|pero|porem|stattdessen)\\b)${CLAUSE}`,
    ].join("|");
    return `(?=${statement})(?<!\\b(?:${negation})\\b(?:${reach}){0,40})`;
};

/** Up to `n` characters of one clause that hold none of the words in `without`. */
export const clear = (without: string, n = 40) => `(?:(?!\\b(?:${without}))${CLAUSE}){0,${n}}?`;
