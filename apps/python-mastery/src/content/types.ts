import type { Localized } from "@mastery/app/registry";
import type { Gradable } from "@mastery/python-engine";

import type { Program } from "./program";

export type { Localized };

/**
 * One level: a short lesson, a task, an editor with starter code, and tests.
 *
 * The learner's program is graded by running it and the reference `solution` on the same inputs and
 * comparing (see @mastery/python-engine grade.ts), so there is no list of expected answers to keep
 * in step. `tests` carry the inputs: the first ones are visible, the `hidden: true` ones only report
 * passed or failed and exist so that code which merely prints the visible answer does not pass.
 */
export interface PythonLevel extends Gradable {
    /** A lowercase slug, unique in the app, never renamed: saves, accounts and classes key on it. */
    id: string;
    title: Localized;
    /**
     * The lesson, short (60 to 160 words per language). A small markdown subset: paragraphs separated
     * by a blank line, `inline code`, **bold**, "- " bullet lists and fenced ```python blocks.
     */
    lesson: Localized;
    /** What to write, one or two sentences, same markup. States what the program reads and prints, or what the function is called. */
    task: Localized;
    /**
     * The editor's first content: usually a comment with the goal and a skeleton. It must NOT pass the tests.
     * The words of its comments are texts (./program.ts), the code is the same in every language.
     */
    starter: Program;
    /** One nudge that does not give the answer away, shown on request. `Inline code` and **bold**, no blocks. */
    hint: Localized;
}

/** A task in a course exam: like a level, worth `points`, with no lesson. */
export interface ExamTask extends Gradable {
    id: string;
    title: Localized;
    task: Localized;
    starter: Program;
    points: number;
}

/**
 * An answer the content tests run next to the reference solution: `pass: true` must be graded as
 * correct (a different but valid way to solve it), `pass: false` as wrong (a typical mistake, or a
 * program that only fits the visible tests).
 */
export interface LevelCase {
    name: string;
    code: string;
    pass: boolean;
}

/** Cases by level (or exam task) id. Kept out of the app bundle: only tests import them. */
export type CaseMap = Readonly<Record<string, readonly LevelCase[]>>;
