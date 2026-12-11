import type { Localized } from "@mastery/app/registry";
import type { Tier } from "@mastery/app/defineApp";

export type { Localized, Tier };

/**
 * Rust Mastery's content model.
 *
 * There is no compiler in the browser (rustc as WebAssembly is tens of megabytes and slow to start),
 * so a level is never "write code, run it". It is a short lesson and a few tasks the learner answers
 * by reasoning about code, the way Rust is actually learnt: predict what a program prints, say which
 * line the compiler rejects, pick the change that makes it compile, put lines in an order the borrow
 * checker accepts, fill in the missing word. Every wrong answer shows the compiler message that
 * Rust itself would print; those messages are curated here (see `content/rustc.ts` for the format)
 * and `npm run verify:snippets -w rust-mastery` checks all of them against a real `rustc`.
 */

/** A piece of text that is shown as it is (code, output) or translated (prose). */
export type Text = string | Localized;

export function isLocalized(text: Text): text is Localized {
    return typeof text === "object";
}

/** Text of a language: English as the fallback, a plain string as it is. */
export function textIn(text: Text, language: string): string {
    if (!isLocalized(text)) return text;
    return language === "de" ? text.de : text.en;
}

// ── Lessons ──────────────────────────────────────────────────────────────────

export type LessonBlock =
    /** A paragraph. `code` and **bold** are marked up inline. */
    | { type: "text"; text: Localized }
    /** A program or a snippet. `play` adds a link that opens it in the Rust Playground. */
    | { type: "code"; code: string; caption?: Localized; output?: string; play?: boolean }
    /** An aside. */
    | { type: "note"; tone: "tip" | "warn"; text: Localized }
    /** What the compiler says, in its own format. */
    | { type: "error"; message: string; caption?: Localized };

// ── Tasks ────────────────────────────────────────────────────────────────────

interface TaskBase {
    /** Unique inside its level, a lowercase slug ("t1"). Never renamed once shipped. */
    id: string;
    prompt: Localized;
    /** The program the question is about. A full program (with `fn main`) can be opened in the Playground. */
    code?: string;
    /** A nudge the learner can ask for: where to look, never the answer itself. */
    hint: Localized;
    /** Shown once the task is solved, and in an exam's review. */
    explain: Localized;
}

export interface ChoiceOption {
    label: Text;
    correct?: true;
    /** Why this answer is wrong, shown when it was picked. */
    why?: Localized;
}

/**
 * One right answer among several. `output` asks what a program prints (an option may be the
 * compiler's refusal), `compile` asks whether it compiles at all, `concept` is a plain question.
 * Options whose label is code or program output are not translated; `mono` sets them in code type.
 */
export interface ChoiceTask extends TaskBase {
    kind: "choice";
    variant: "output" | "compile" | "concept";
    options: readonly ChoiceOption[];
    mono?: boolean;
    /**
     * What the program in `code` really does, for `npm run verify:snippets`: it compiles (and prints
     * the correct option's label when that is a plain string), fails to compile, or panics. Left
     * out, an `output` task with a plain-string answer means "compiles and prints exactly that".
     */
    result?: "compiles" | "error" | "panic";
}

/** Click the line (or lines) the compiler rejects. `error` is what it says, shown once solved. */
export interface LinesTask extends TaskBase {
    kind: "lines";
    code: string;
    /** 1-based line numbers of `code`; the learner has to select exactly these. */
    answer: readonly number[];
    error: string;
    /** Why a tempting line is not the answer, by 1-based line number; shown when that line was picked. */
    wrong?: Readonly<Record<number, Localized>>;
}

export interface FixOption {
    /** The lines that replace `target`. An empty string deletes them. */
    code: string;
    ok?: true;
    /** What rustc prints for this change, when it makes things worse; shown when it was picked. */
    message?: string;
    /** Why it is not the answer, when it compiles but misses the point or `message` needs context. */
    why?: Localized;
}

/** A program that does not compile, with the compiler's message: pick the change that fixes it. */
export interface FixTask extends TaskBase {
    kind: "fix";
    code: string;
    error: string;
    /** 1-based, inclusive range of `code` that the options replace. */
    target: readonly [number, number];
    options: readonly FixOption[];
}

/** Put the lines in an order that compiles (and prints `output`). `lines` is the canonical order. */
export interface ArrangeTask extends TaskBase {
    kind: "arrange";
    /** The lines of the program in a correct order, one line each; indentation is part of the string. */
    lines: readonly string[];
    /** How the lines are shown at first: a permutation of 0..n-1. It is never the solution. */
    start: readonly number[];
    /** Other orders that are just as correct, as permutations of `lines`' indices. */
    accept?: readonly (readonly number[])[];
    /** What the program prints, for a learner to check against. */
    output?: string;
}

export interface Blank {
    /** Every spelling that is right; spaces are compared loosely (`Vec<i32>` and `Vec< i32 >` are equal). */
    accept: readonly string[];
    /** A word bank. Without one the learner types the answer. */
    choices?: readonly string[];
}

/** Code with gaps `__1__`, `__2__`, … to fill in. */
export interface BlankTask extends TaskBase {
    kind: "blank";
    code: string;
    blanks: readonly Blank[];
    /** Why a word of the word bank does not fit, by that word; shown when it was chosen. */
    wrong?: Readonly<Record<string, Localized>>;
}

export type Task = ChoiceTask | LinesTask | FixTask | ArrangeTask | BlankTask;
export type TaskKind = Task["kind"];

// ── Courses ──────────────────────────────────────────────────────────────────

export interface Level {
    /** A lowercase slug, unique in the app, never renamed: saves, accounts and classes key on it. */
    id: string;
    title: Localized;
    /** One line for the course map. */
    summary: Localized;
    lesson: readonly LessonBlock[];
    tasks: readonly Task[];
}

export interface Course {
    id: string;
    tier: Tier;
    title: Localized;
    description: Localized;
    levels: readonly Level[];
}
