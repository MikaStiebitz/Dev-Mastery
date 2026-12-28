import type { Localized } from "@mastery/i18n/text";

/**
 * The shapes of Frontend Mastery's content: courses, levels, the tasks of a level and the checks that
 * grade them.
 *
 * Everything here is plain data (no functions), so a level is the same object in the app, in the
 * content tests and, one day, in the Worker. A check says what the browser must show, never which
 * characters the learner typed: the preview is rendered by the real layout engine and the grader reads
 * back computed styles and element geometry from it (`lib/grade`).
 */

export type { Localized };

/** Which toolchain turns the learner's code into a page. */
export type Engine = "css" | "tailwind";

/** The width (and optionally height) the preview is laid out at while a check is evaluated. */
export interface Viewport {
    width: number;
    height?: number;
}

/**
 * A number to match, in px unless the check says otherwise: an exact value (within half a pixel), a
 * range, or a value with its own tolerance.
 */
export type Num = number | { min?: number; max?: number } | { approx: number; tol?: number };

/** How two boxes relate. `value` (where the relation takes one) is a distance in px. */
export type Relation =
    /** `a` starts at or after the right edge of `b` and the two share a row. */
    | "right-of"
    /** `a` starts at or below the bottom edge of `b`. */
    | "below"
    /** The top edges are within a pixel or two: they sit in the same row. */
    | "same-row"
    /** The left edges are within a pixel or two: they sit in the same column. */
    | "same-column"
    | "same-width"
    | "same-height"
    /** `a` is completely inside `b`. */
    | "inside"
    /** `a` is centred in `b`, horizontally and vertically. */
    | "centered"
    | "centered-x"
    | "centered-y"
    /** The horizontal distance from the right edge of `b` to the left edge of `a` is `value`. */
    | "gap-x"
    /** The vertical distance from the bottom edge of `b` to the top edge of `a` is `value`. */
    | "gap-y"
    /** The two boxes do not share any area. */
    | "apart"
    /** The two boxes overlap. */
    | "overlap"
    /** `a` is painted over `b` where the two overlap (they must overlap). */
    | "on-top";

/** Emulated element states. The grader applies them to a copy of the stylesheet; nothing is clicked. */
export type PseudoState = "hover" | "focus" | "focus-visible" | "active" | "focus-within";

interface Scoped {
    /** Lay the preview out at this size while checking (media and container queries follow). */
    at?: Viewport;
    /** Which of the matching elements: 0 is the first. Left out, the first one. */
    nth?: number;
}

/** What a computed style must be: one of `is`, a `match`, and/or none of `not`. */
interface Expected {
    is?: string | readonly string[];
    match?: string;
    not?: string | readonly string[];
    /** The wanted value in the learner's notation, for the message of a failed `match`. */
    want?: string;
}

export type Check = CheckKinds & {
    /**
     * The whole sentence the learner reads when this check fails, instead of one built from the check.
     * For checks whose selector would not tell them anything ("an image must have a text for it").
     */
    say?: Localized;
};

type CheckKinds =
    /** How many elements match: at least `min` (default 1) and at most `max`. */
    | { kind: "exists"; sel: string; min?: number; max?: number }
    /**
     * A computed style equals one of the values (colours are normalised first, so `red`, `#f00` and
     * `rgb(255 0 0)` are the same), matches the regular expression `match`, or is anything but `not`
     * ("some shadow": `not: "none"`). `want` is what the learner reads when a `match` fails: write the
     * value the way they would type it (`0 8px 24px rgb(0 0 0 / …)`), never leave them with a pattern.
     */
    | ({ kind: "style"; sel: string; prop: string } & Expected & Scoped)
    /** A computed length or number, read as a plain number (`16px` is 16). */
    | ({ kind: "num"; sel: string; prop: string; value: Num } & Scoped)
    /** The element's box in the page, in px from the top left of the preview. Only what is given is checked. */
    | ({ kind: "box"; sel: string; x?: Num; y?: Num; w?: Num; h?: Num } & Scoped)
    /** How two elements sit to each other. */
    | ({ kind: "rel"; a: string; b: string; rel: Relation; value?: Num } & Scoped)
    /** A computed style of an element in a pseudo state (`:hover`, `:focus`, ...). */
    | ({ kind: "state"; state: PseudoState; sel: string; prop: string } & Expected & Scoped)
    /** Tailwind: the element's class list has all of `has`, at least one of `anyOf`, and none of `lacks`. */
    | {
          kind: "class";
          sel: string;
          has?: readonly string[];
          anyOf?: readonly string[];
          lacks?: readonly string[];
          nth?: number;
      }
    /** An attribute of an element, exactly one of the values, or present when `is` is left out. */
    | { kind: "attr"; sel: string; attr: string; is?: string | readonly string[]; nth?: number }
    /** The element's text contains this (case-insensitive). */
    | { kind: "text"; sel: string; contains: string; nth?: number }
    /** The page does not scroll sideways at this width. */
    | { kind: "no-overflow-x"; at?: Viewport }
    /**
     * A running CSS animation, read at a point of one round: `progress` 0 is its start, 0.5 halfway,
     * 1 its end. Passes when one of `values` (computed property to value) is what the browser shows
     * there, so `rotate: 90deg` counts like `transform: rotate(90deg)`.
     */
    | ({ kind: "animated"; sel: string; progress: number; values: Readonly<Record<string, string>> } & Scoped)
    /**
     * The accessible name of every match (or of the `nth`), as a screen reader would get it: from
     * `aria-labelledby`, `aria-label`, a `<label>`, `alt`, a fieldset's legend, or the text inside.
     * `title` and `placeholder` do not count. With `match`, the name must fit that pattern.
     */
    | { kind: "name"; sel: string; match?: string; want?: string; nth?: number }
    /** The text `aria-describedby` points to fits `match`. */
    | { kind: "description"; sel: string; match: string; want: string; nth?: number }
    /** Every match has a `<label>` element of its own with text that shows. */
    | { kind: "label"; sel: string }
    /** One `h1`, it comes first, no heading jumps over a level and none is empty. */
    | { kind: "headings" }
    /**
     * Every match's text stands out from what is behind it by at least this contrast ratio. Left out,
     * WCAG's: 4.5, or 3 for large text (24px, or 18.66px bold).
     */
    | { kind: "contrast"; sel: string; min?: number }
    /** Every match can be reached with the Tab key. */
    | { kind: "focusable"; sel: string }
    /** The first stop of the Tab key is a link that jumps to the `main` element. */
    | { kind: "skip-link" };

export interface Task {
    /** Unique within the level. */
    id: string;
    /** What to do, one or two sentences. Backticks mark code. */
    prompt: Localized;
    /** All of them must pass. */
    checks: readonly Check[];
}

/** A piece of the lesson text above the editor. */
export type LessonBlock =
    | { kind: "p"; text: Localized }
    /**
     * A sample to read. `words` are the comments and explanations in it, in reading order and exactly as
     * they stand in the code: they are shown in the learner's language, everything around them stays.
     */
    | { kind: "code"; lang: "css" | "html"; code: string; caption?: Localized; words?: readonly Localized[] }
    /** A small remark: the pitfall, the rule of thumb, the "why". */
    | { kind: "tip"; text: Localized };

export interface Files {
    /** The body of the page (and for Tailwind levels, where the classes are written). */
    html: string;
    /** The stylesheet. For Tailwind it is the optional extra stylesheet: `@theme`, `@apply`, ... */
    css: string;
}

export interface LevelContent {
    /** A lowercase slug, never renamed: saves, accounts and the Worker's catalog key on it. */
    id: string;
    title: Localized;
    /** One line: what you can do afterwards. Also the page description. */
    goal: Localized;
    /** Defaults to the course's engine. */
    engine?: Engine;
    lesson: readonly LessonBlock[];
    /** What the editor starts with. */
    starter: Files;
    /** Which tabs the learner may edit. Defaults to `["css"]` (`["html"]` for Tailwind). */
    editable?: readonly ("html" | "css")[];
    /** The preview's width in px (default 600). Checks without their own `at` are laid out at this width. */
    previewWidth?: number;
    /** Offer a phone / tablet / desktop switch above the preview. */
    responsive?: boolean;
    tasks: readonly Task[];
    /** Progressive hints, from a nudge to nearly the answer. */
    hints: readonly Localized[];
    /** A complete answer: must pass every check. The content tests run it. */
    solution: Partial<Files>;
    /** Plausible mistakes: each must fail at least one check. The content tests run them. */
    wrong?: readonly (Partial<Files> & { why?: string })[];
}

export type CourseId = "css-basics" | "html-a11y" | "css-layout" | "css-modern" | "tailwind" | "battles";

export interface CourseContent {
    id: CourseId;
    tier: "beginner" | "advanced" | "pro";
    engine: Engine;
    title: Localized;
    description: Localized;
    /** The course that must be finished first. `null`: open from the start. Left out: the one before. */
    requires?: string | null;
    levels: readonly LevelContent[];
}

// ── Battles ────────────────────────────────────────────────────────────────────────────────────────

/** The width a page is laid out at (and graded at) unless a level says otherwise. */
export const DEFAULT_PREVIEW_WIDTH = 600;

/** A battle scene is this big, in px. The body of the page is exactly this canvas. */
export const SCENE = { width: 400, height: 300 } as const;

/** What it takes to pass a battle: the match in percent for one, two and three stars. */
export const BATTLE_STARS = { one: 90, two: 96, three: 99 } as const;

export interface BattleContent {
    /** A lowercase slug, never renamed. */
    id: string;
    title: Localized;
    goal: Localized;
    /** The picture to rebuild: its own HTML and CSS, rendered like the learner's. */
    target: Files;
    /** What the editor starts with (a blank scene, sometimes a head start). */
    starter: Files;
    /** The rules of this scene: the colours it uses, what is allowed. */
    brief: readonly Localized[];
    /** The size to beat: a clever solution is shorter than this many characters (HTML + CSS). */
    par: number;
    hints: readonly Localized[];
    /** A full answer: must match the target (the content tests run it) and is shown after solving. */
    solution: Files;
    wrong?: readonly (Partial<Files> & { why?: string })[];
}
