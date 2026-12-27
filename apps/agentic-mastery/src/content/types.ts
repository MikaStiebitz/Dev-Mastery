import type { Localized } from "@mastery/app/registry";
import type { Tier } from "@mastery/app/defineApp";

import type { RubricPatterns } from "./rubricPatterns/types";

export type { Localized, Tier };

/**
 * Every visible string is `{ en, de }`. Inline markup in a string: `code` in backticks and **bold**.
 * Nothing else is interpreted (no HTML), see `components/RichText.tsx`.
 */

/* ── Lesson blocks ─────────────────────────────────────────────────────────────────────────── */

export type Block =
    | { type: "p"; text: Localized }
    | { type: "h"; text: Localized }
    | { type: "list"; items: readonly Localized[]; ordered?: boolean }
    /** Language-neutral code or configuration (a JSON file, a shell command, a CLAUDE.md excerpt). A label is a file name, or words to translate. */
    | { type: "code"; code: string; label?: string | Localized }
    /** An example prompt, translated like any other text. `tone` colours it as a weak or a good one. */
    | { type: "prompt"; text: Localized; label?: Localized; tone?: "weak" | "good" }
    /** A weak and a better version side by side, with what changed. */
    | { type: "compare"; weak: Localized; good: Localized; note?: Localized }
    | { type: "callout"; tone: "tip" | "warn" | "note"; text: Localized; title?: Localized }
    | { type: "table"; head: readonly Localized[]; rows: readonly (readonly Localized[])[] }
    /** Official sources to read next. `href` must be https; a label is the name of the (English) page. */
    | { type: "links"; items: readonly { label: string | Localized; href: string; note?: Localized }[] };

/* ── Quiz ──────────────────────────────────────────────────────────────────────────────────── */

export interface Choice {
    text: Localized;
    correct?: boolean;
    /** Shown after answering, for a wrong choice that deserves its own explanation. */
    why?: Localized;
}

export interface Question {
    /** Unique within its level (or exam pool). */
    id: string;
    prompt: Localized;
    /** Optional language-neutral snippet shown under the prompt. */
    code?: string;
    /** 3 to 5 choices; exactly one is `correct`, or two or more when `multiple` is set. */
    choices: readonly Choice[];
    /** Several answers are right: all of them, and nothing else, must be ticked. */
    multiple?: boolean;
    explain: Localized;
}

/* ── Rubric (prompt rewrite exercises) ─────────────────────────────────────────────────────── */

/**
 * A deterministic text rule, checked on the learner's text lowercased with accents folded
 * (`normalize` in `lib/rubric.ts`). Terms are matched as substrings, so "beispiel" also matches
 * "Beispiele". Write terms in lowercase, and give the words of all seven languages: a learner may
 * answer in any of them, whatever the interface language is (`rubrics.ts`, `rubricPatterns/`).
 */
export type Rule =
    /** At least one of the terms appears. */
    | { kind: "any"; terms: readonly string[] }
    /** At least `min` different terms appear. */
    | { kind: "count"; terms: readonly string[]; min: number }
    /** A regular expression (flags default to "i") matches. */
    | { kind: "regex"; pattern: string; flags?: string }
    /** At least `min` of the regular expressions match: each stands for another thing to mention. */
    | { kind: "matches"; patterns: readonly string[]; min: number }
    | { kind: "minWords"; count: number }
    | { kind: "minLines"; count: number }
    | { kind: "and"; rules: readonly Rule[] }
    | { kind: "or"; rules: readonly Rule[] }
    | { kind: "not"; rule: Rule }
    /** Only in a text written in English or German: for a word that means something else in another language. */
    | { kind: "english"; rule: Rule }
    /**
     * The statement in one of the other five languages, only in a text written in that language: "Termin" is
     * no Portuguese "terminado". The patterns come with the grader, not with the content.
     */
    | { kind: "others"; rule: (patterns: RubricPatterns) => Rule };

export interface RubricCheck {
    id: string;
    /** What a good prompt does ("Names the goal"). */
    label: Localized;
    /** What to add when this check fails. */
    hint: Localized;
    rule: Rule;
}

/* ── Exercises ─────────────────────────────────────────────────────────────────────────────── */

/** Rewrite a weak prompt; graded by the rubric, then a self-check. */
export interface RewriteExercise {
    kind: "rewrite";
    scenario: Localized;
    /** The weak prompt the learner starts from. It must FAIL the rubric (at least `passAt` is not met). */
    weak: Localized;
    checks: readonly RubricCheck[];
    /** How many checks must pass. Defaults to all of them. */
    passAt?: number;
    /** A model answer. It must PASS the rubric in every language. */
    model: Localized;
    /** Things only the learner can judge ("I could tell from the answer whether it worked"). All must be ticked. */
    selfCheck: readonly Localized[];
    explain: Localized;
}

/** A choice in a builder slot: `text` is the raw fragment put into the file. */
export interface BuilderOption {
    id: string;
    text: string;
    /** Short label shown on the option; defaults to `text`. */
    label?: Localized;
    ok: boolean;
    /** Why it is right or wrong. */
    why: Localized;
}

export interface BuilderSlot {
    id: string;
    label: Localized;
    help?: Localized;
    options: readonly BuilderOption[];
}

/**
 * Assemble a real file from parts. `template` has `{{slotId}}` placeholders, replaced by the chosen
 * option's `text`; the result is parsed and checked by a real validator (`lib/builders.ts`).
 */
export interface BuilderExercise {
    kind: "builder";
    format: "mcp-json" | "skill-md";
    goal: Localized;
    /** The file's name as shown above the preview ("mcp.json", "SKILL.md"). */
    filename: string;
    template: string;
    slots: readonly BuilderSlot[];
    explain: Localized;
}

export interface TranscriptStep {
    id: string;
    who: "user" | "agent" | "tool" | "result" | "web";
    /** What was said or shown, with the usual inline markup. */
    say?: Localized;
    /** A command, a diff or a tool call, language-neutral. */
    code?: string;
}

export interface Risk {
    step: string;
    why: Localized;
    safer: Localized;
}

/** An agent transcript: click every dangerous step. Safe steps clicked are mistakes. */
export interface SpotExercise {
    kind: "spot";
    scenario: Localized;
    steps: readonly TranscriptStep[];
    /** One to three dangerous steps. All must be found. */
    risks: readonly Risk[];
    explain: Localized;
}

/** Put the items in order. The array is the correct order; the screen shows it shuffled. */
export interface OrderExercise {
    kind: "order";
    prompt: Localized;
    items: readonly { id: string; text: Localized }[];
    /** Neighbouring items that may stand in any order among themselves, as groups of ids. */
    anyOrder?: readonly (readonly string[])[];
    explain: Localized;
}

export interface DiffLine {
    id: string;
    /** Added, removed or unchanged. */
    kind: "add" | "del" | "ctx";
    /** One line of code, language-neutral. */
    code: string;
}

export interface Finding {
    /** The lines that show this problem; marking any of them finds it. A line belongs to one finding at most. */
    lines: readonly string[];
    why: Localized;
    safer: Localized;
}

/** A code change to review: mark the lines that should not be merged. Other lines marked are mistakes. */
export interface DiffExercise {
    kind: "diff";
    scenario: Localized;
    /** The file name shown above the change. */
    file: string;
    lines: readonly DiffLine[];
    /** One to three problems. All must be found. */
    findings: readonly Finding[];
    explain: Localized;
}

/** Match each left item with its right item (one to one). */
export interface MatchExercise {
    kind: "match";
    prompt: Localized;
    pairs: readonly { id: string; left: Localized; right: Localized }[];
    explain: Localized;
}

export type Exercise = RewriteExercise | BuilderExercise | SpotExercise | DiffExercise | OrderExercise | MatchExercise;

/* ── Levels and courses ────────────────────────────────────────────────────────────────────── */

export interface LessonLevel {
    kind: "lesson";
    /** A lowercase slug, unique in the app, never renamed. */
    id: string;
    title: Localized;
    /** One line under the title in the course list. */
    summary: Localized;
    blocks: readonly Block[];
    /** Two to five one-line takeaways shown at the end. */
    takeaways: readonly Localized[];
}

export interface QuizLevel {
    kind: "quiz";
    id: string;
    title: Localized;
    summary: Localized;
    questions: readonly Question[];
}

export type ExerciseLevel = { id: string; title: Localized; summary: Localized } & {
    kind: "exercise";
    exercise: Exercise;
};

export type LevelContent = LessonLevel | QuizLevel | ExerciseLevel;

export interface CourseContent {
    /** Never renamed. `beginner`, `advanced` and `pro` equal their tier; later courses have their own id. */
    id: string;
    tier: Tier;
    /** The course that unlocks this one; defaults to the course before it in `COURSES`, `null` for none. */
    requires?: string | null;
    title: Localized;
    description: Localized;
    levels: readonly LevelContent[];
    /** The final exam's question pool: at least 15 questions; each attempt draws `EXAM_QUESTIONS`. */
    exam: readonly Question[];
}

/** Questions per exam attempt, and the share needed to pass. */
export const EXAM_QUESTIONS = 12;
export const EXAM_PASS_PERCENT = 70;
