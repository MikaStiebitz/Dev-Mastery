import type { Check, Localized, Num, PseudoState, Relation, Viewport } from "~/content/types";

import {
    contrastOf,
    headingProblem,
    hasVisibleLabel,
    accessibleDescription,
    accessibleName,
    isTabbable,
    firstTabbable,
} from "./a11y";

/**
 * The grader: reads back what the browser really rendered.
 *
 * The preview is a sandboxed iframe without scripts (`sandbox="allow-same-origin"`): the learner's
 * code cannot run anything, but this module, running in the page around it, can read the frame's
 * document. A check is answered with `getComputedStyle` and `getBoundingClientRect`, so `display: flex`
 * counts however it was written (a shorthand, a class, a rule further down the cascade), and a layout
 * counts when the boxes really sit there. Nothing here looks at the learner's source text.
 *
 * Layout and style are synchronous, so a check "at 375 px" resizes the frame, reads, and goes back.
 */

/** Why a check failed, as data: the page words it in the learner's language. */
type FailureKind =
    | { code: "missing"; sel: string }
    | { code: "count"; sel: string; got: number; min: number; max: number | null }
    | { code: "style"; sel: string; prop: string; got: string; want: string }
    /** The property has a value the task rules out (`not`): still `none`, still the old colour. */
    | { code: "unwanted"; sel: string; prop: string; got: string }
    | { code: "num"; sel: string; prop: string; got: number; want: string }
    | { code: "box"; sel: string; part: string; got: number; want: string }
    /** `want` is set for the relations that measure a distance (`gap-x`, `gap-y`): then `got` is the distance. */
    | { code: "rel"; a: string; b: string; rel: Relation; got: string; want?: string }
    | { code: "class"; sel: string; class: string; has: boolean }
    | { code: "attr"; sel: string; attr: string; got: string | null; want: string }
    | { code: "text"; sel: string; contains: string }
    | { code: "overflow"; got: number; max: number }
    | { code: "selector"; sel: string }
    /** No `@keyframes` animation runs on the element. */
    | { code: "still"; sel: string }
    | { code: "frame"; sel: string; progress: number; prop: string; got: string; want: string }
    /** `got` is the accessible name the element has, empty when it has none. */
    | { code: "name"; sel: string; got: string; want?: string }
    | { code: "description"; sel: string; got: string; want: string }
    | { code: "label"; sel: string }
    | { code: "headings"; problem: "none" | "several" | "first" | "skip" | "empty"; level: number; after: number }
    | { code: "contrast"; sel: string; got: number; min: number }
    /** The text is hidden, or sits on a picture or gradient, so its contrast has no number. */
    | { code: "unreadable"; sel: string; why: "hidden" | "image" }
    | { code: "focusable"; sel: string }
    | { code: "skip-link" };

/**
 * `nth` (counted from 1) says which of several matching elements the check looked at, when not the
 * first; `at` the width in px the check laid the page out at, when it has its own; `say` is the
 * check's own sentence, shown instead.
 */
export type Failure = FailureKind & { nth?: number; at?: number; say?: Localized };

export type CheckResult = { ok: true } | { ok: false; failure: Failure };

const PASS: CheckResult = { ok: true };
const fail = (failure: Failure): CheckResult => ({ ok: false, failure });

// ── Numbers ────────────────────────────────────────────────────────────────────────────────────────

const DEFAULT_TOL = 0.75;

export function numMatches(got: number, want: Num): boolean {
    if (typeof want === "number") return Math.abs(got - want) <= DEFAULT_TOL;
    if ("approx" in want) return Math.abs(got - want.approx) <= (want.tol ?? DEFAULT_TOL);
    return (want.min === undefined || got >= want.min - 0.01) && (want.max === undefined || got <= want.max + 0.01);
}

export function describeNum(want: Num): string {
    if (typeof want === "number") return String(want);
    // The tolerance is the grader's business; the learner aims for the value.
    if ("approx" in want) return String(want.approx);
    if (want.min !== undefined && want.max !== undefined) return `${want.min} – ${want.max}`;
    if (want.min !== undefined) return `≥ ${want.min}`;
    return `≤ ${want.max ?? "?"}`;
}

/** The unit a computed number is shown with: most are lengths, a few are plain numbers or times. */
export function unitOf(prop: string): string {
    if (/^(opacity|z-index|order|flex-grow|flex-shrink|font-weight|aspect-ratio|column-count)$/.test(prop)) return "";
    if (/(duration|delay)$/.test(prop)) return "s";
    return "px";
}

// ── The frame ──────────────────────────────────────────────────────────────────────────────────────

interface Frame {
    el: HTMLIFrameElement;
    doc: Document;
    win: Window & typeof globalThis;
}

function frameOf(el: HTMLIFrameElement): Frame | null {
    const doc = el.contentDocument;
    const win = el.contentWindow as (Window & typeof globalThis) | null;
    if (!doc || !win || !doc.body) return null;
    return { el, doc, win };
}

function query(frame: Frame, sel: string): Element[] | "bad-selector" {
    try {
        return [...frame.doc.querySelectorAll(sel)];
    } catch {
        return "bad-selector";
    }
}

/** Runs `read` with the preview laid out at `at`, and puts the size back. */
function atViewport<T>(frame: Frame, at: Viewport | undefined, read: () => T): T {
    if (!at) return read();
    const style = frame.el.style;
    const before = { width: style.width, height: style.height, maxWidth: style.maxWidth, minWidth: style.minWidth };
    style.maxWidth = "none";
    style.minWidth = "0";
    style.width = `${at.width}px`;
    if (at.height) style.height = `${at.height}px`;
    // Reading a layout property flushes style and layout, so media and container queries have caught up.
    void frame.el.offsetWidth;
    void frame.doc.documentElement.offsetWidth;
    try {
        return read();
    } finally {
        style.width = before.width;
        style.height = before.height;
        style.maxWidth = before.maxWidth;
        style.minWidth = before.minWidth;
        void frame.el.offsetWidth;
    }
}

/** Transitions would hand back half-way values right after a resize; checks read the end state. */
function withoutMotion<T>(frame: Frame, prop: string, read: () => T): T {
    if (/^(transition|animation)/.test(prop)) return read();
    const style = frame.doc.createElement("style");
    style.textContent = "*,*::before,*::after{transition:none!important;animation-play-state:paused!important}";
    frame.doc.head.append(style);
    try {
        return read();
    } finally {
        style.remove();
    }
}

// ── Values ─────────────────────────────────────────────────────────────────────────────────────────

const COLOR_PROP = /color|^background$|^background-image$|^border$|^outline$|fill|stroke|shadow|caret|accent/;

/** The computed form of a value, by letting the browser compute it on a probe element. */
function normalise(frame: Frame, prop: string, value: string): string {
    const trimmed = value.trim().replace(/\s+/g, " ");
    if (!COLOR_PROP.test(prop)) return trimmed.toLowerCase();
    const probe = frame.doc.createElement("span");
    probe.style.setProperty(prop, trimmed);
    probe.style.display = "none";
    frame.doc.body.append(probe);
    try {
        // `display: none` still computes values; an unknown value leaves the property empty.
        const computed = frame.win.getComputedStyle(probe).getPropertyValue(prop);
        return (probe.style.getPropertyValue(prop) ? computed : trimmed).trim().replace(/\s+/g, " ").toLowerCase();
    } finally {
        probe.remove();
    }
}

function styleOf(frame: Frame, el: Element, prop: string): string {
    return frame.win.getComputedStyle(el).getPropertyValue(prop).trim().replace(/\s+/g, " ").toLowerCase();
}

function wants(is: string | readonly string[] | undefined): readonly string[] {
    if (is === undefined) return [];
    return typeof is === "string" ? [is] : is;
}

const PLAIN_COLOR = /(^|-)color$|^(fill|stroke)$/;

/** A CSS colour as sRGB + alpha, by letting a canvas parse it (any syntax: hex, hsl, oklch, color-mix). */
function toRgba(value: string): [number, number, number, number] | null {
    const context = document.createElement("canvas").getContext("2d", { willReadFrequently: true });
    if (!context) return null;
    const read = (seed: string) => {
        context.clearRect(0, 0, 1, 1);
        context.fillStyle = seed;
        context.fillStyle = value;
        context.fillRect(0, 0, 1, 1);
        return context.getImageData(0, 0, 1, 1).data;
    };
    // An invalid colour leaves the seed in place; two different seeds tell the two cases apart.
    const a = read("#010203");
    const b = read("#fafbfc");
    if (a[0] !== b[0] || a[1] !== b[1] || a[2] !== b[2] || a[3] !== b[3]) return null;
    return [a[0] ?? 0, a[1] ?? 0, a[2] ?? 0, (a[3] ?? 0) / 255];
}

export function colorsEqual(a: string, b: string): boolean {
    const x = toRgba(a);
    const y = toRgba(b);
    if (!x || !y) return false;
    // Two fully transparent colours are the same whatever their channels say.
    if (x[3] < 0.01 && y[3] < 0.01) return true;
    return (
        Math.abs(x[0] - y[0]) <= 3 &&
        Math.abs(x[1] - y[1]) <= 3 &&
        Math.abs(x[2] - y[2]) <= 3 &&
        Math.abs(x[3] - y[3]) <= 0.03
    );
}

/** A value that is a colour whatever the property is called: the way to compare custom properties. */
function isColor(value: string): boolean {
    return toRgba(value) !== null;
}

/** A computed `transform` against the matrix the browser makes of `value`: `rotate(1turn)` is `rotate(360deg)`. */
function sameTransform(frame: Frame, value: string, got: string): boolean {
    const probe = frame.doc.createElement("div");
    probe.style.transform = value;
    probe.style.width = probe.style.height = "0";
    probe.style.position = "absolute";
    frame.doc.body.append(probe);
    try {
        const want = frame.win.getComputedStyle(probe).transform.toLowerCase();
        const numbers = (matrix: string) =>
            (matrix === "none" ? "matrix(1,0,0,1,0,0)" : matrix).match(/-?[\d.]+(e-?\d+)?/g);
        const a = numbers(want);
        const b = numbers(got);
        return !!a && !!b && a.length === b.length && a.every((n, i) => Math.abs(Number(n) - Number(b[i])) < 0.02);
    } finally {
        probe.remove();
    }
}

function equalsOne(frame: Frame, prop: string, got: string, values: readonly string[]): boolean {
    if (PLAIN_COLOR.test(prop)) return values.some(candidate => colorsEqual(candidate, got));
    if (prop === "transform") return values.some(candidate => sameTransform(frame, candidate, got));
    return values.some(candidate => {
        if (normalise(frame, prop, candidate) === got || candidate.toLowerCase() === got) return true;
        // A custom property keeps the text it was given: `--accent: rgb(124 58 237)` is still `#7c3aed`.
        return prop.startsWith("--") && isColor(candidate) && isColor(got) && colorsEqual(candidate, got);
    });
}

interface Expectation {
    is?: string | readonly string[];
    match?: string;
    not?: string | readonly string[];
}

/** Null when the value is what the check wants, else which kind of miss it is. */
function styleMiss(frame: Frame, prop: string, got: string, want: Expectation): "style" | "unwanted" | null {
    if (want.not !== undefined && equalsOne(frame, prop, got, wants(want.not))) return "unwanted";
    if (want.match !== undefined) return new RegExp(want.match, "i").test(got) ? null : "style";
    if (want.is !== undefined) return equalsOne(frame, prop, got, wants(want.is)) ? null : "style";
    return null;
}

/** What a failed check asks for, for the message: the check's own wording before a bare pattern. */
function describeWant(want: Expectation & { want?: string }): string {
    if (want.want !== undefined) return want.want;
    if (want.match !== undefined) return `/${want.match}/`;
    return wants(want.is).join(" | ");
}

function styleFailure(
    frame: Frame,
    sel: string,
    prop: string,
    got: string,
    check: Expectation & { want?: string },
): CheckResult {
    const miss = styleMiss(frame, prop, got, check);
    if (miss === null) return PASS;
    const shown = PLAIN_COLOR.test(prop) ? asHex(got) : got;
    if (miss === "unwanted") return fail({ code: "unwanted", sel, prop, got: shown });
    return fail({ code: "style", sel, prop, got: shown, want: describeWant(check) });
}

/**
 * An opaque `rgb(27, 27, 31)` as `#1b1b1f`: tasks name their colours in hex, and the learner should be
 * able to compare "is" and "wanted" at a glance; no colour at all reads `transparent`. Anything else
 * (half see-through, oklch, ...) stays as it is.
 */
export function asHex(value: string): string {
    if (value === "rgba(0, 0, 0, 0)") return "transparent";
    const rgb = /^rgb\((\d+), (\d+), (\d+)\)$/.exec(value);
    if (!rgb) return value;
    return `#${rgb
        .slice(1, 4)
        .map(channel => Number(channel).toString(16).padStart(2, "0"))
        .join("")}`;
}

// ── Geometry ───────────────────────────────────────────────────────────────────────────────────────

interface Box {
    x: number;
    y: number;
    w: number;
    h: number;
}

function boxOf(frame: Frame, el: Element): Box {
    const rect = el.getBoundingClientRect();
    return { x: rect.left, y: rect.top, w: rect.width, h: rect.height };
}

const right = (b: Box) => b.x + b.w;
const bottom = (b: Box) => b.y + b.h;
const cx = (b: Box) => b.x + b.w / 2;
const cy = (b: Box) => b.y + b.h / 2;
const EDGE = 1.5;

/** Which of two overlapping elements the browser paints on top, asked at the middle of the shared area. */
function paintsOver(frame: Frame, a: Element, b: Element): { ok: boolean; got: string } {
    const x = boxOf(frame, a);
    const y = boxOf(frame, b);
    const left = Math.max(x.x, y.x);
    const top = Math.max(x.y, y.y);
    const width = Math.min(right(x), right(y)) - left;
    const height = Math.min(bottom(x), bottom(y)) - top;
    if (width < 1 || height < 1) return { ok: false, got: "apart" };
    const point = [left + width / 2, top + height / 2] as const;
    // `elementFromPoint` only sees what is in the frame's window: make it tall enough for the point.
    const style = frame.el.style;
    const before = style.height;
    if (point[1] >= frame.win.innerHeight) {
        style.height = `${Math.ceil(point[1]) + 20}px`;
        void frame.el.offsetHeight;
    }
    try {
        const hit = frame.doc.elementFromPoint(...point);
        return { ok: !!hit && a.contains(hit) && !(b !== a && a.contains(b) && b.contains(hit)), got: "under" };
    } finally {
        style.height = before;
    }
}

function relationHolds(rel: Relation, a: Box, b: Box, value: Num | undefined): { ok: boolean; got: string } {
    const round = (n: number) => Math.round(n * 10) / 10;
    switch (rel) {
        case "right-of":
            return {
                ok: a.x >= right(b) - EDGE && Math.abs(a.y - b.y) <= Math.max(a.h, b.h),
                got: `x ${round(a.x)} / ${round(right(b))}`,
            };
        case "below":
            return { ok: a.y >= bottom(b) - EDGE, got: `y ${round(a.y)} / ${round(bottom(b))}` };
        case "same-row":
            return { ok: Math.abs(a.y - b.y) <= EDGE, got: `${round(a.y)} / ${round(b.y)}` };
        case "same-column":
            return { ok: Math.abs(a.x - b.x) <= EDGE, got: `${round(a.x)} / ${round(b.x)}` };
        case "same-width":
            return { ok: Math.abs(a.w - b.w) <= EDGE, got: `${round(a.w)} / ${round(b.w)}` };
        case "same-height":
            return { ok: Math.abs(a.h - b.h) <= EDGE, got: `${round(a.h)} / ${round(b.h)}` };
        case "inside":
            return {
                ok:
                    a.x >= b.x - EDGE &&
                    a.y >= b.y - EDGE &&
                    right(a) <= right(b) + EDGE &&
                    bottom(a) <= bottom(b) + EDGE,
                got: "outside",
            };
        case "centered":
            return {
                ok: Math.abs(cx(a) - cx(b)) <= EDGE && Math.abs(cy(a) - cy(b)) <= EDGE,
                got: `${round(cx(a) - cx(b))}, ${round(cy(a) - cy(b))}`,
            };
        case "centered-x":
            return { ok: Math.abs(cx(a) - cx(b)) <= EDGE, got: `${round(cx(a) - cx(b))}` };
        case "centered-y":
            return { ok: Math.abs(cy(a) - cy(b)) <= EDGE, got: `${round(cy(a) - cy(b))}` };
        case "gap-x": {
            const gap = a.x - right(b);
            return { ok: value !== undefined && numMatches(gap, value), got: String(round(gap)) };
        }
        case "gap-y": {
            const gap = a.y - bottom(b);
            return { ok: value !== undefined && numMatches(gap, value), got: String(round(gap)) };
        }
        case "on-top":
            // Needs the elements, not their boxes: `paintsOver`.
            return { ok: false, got: "" };
        case "apart": {
            const overlap =
                a.x < right(b) - 0.5 && right(a) > b.x + 0.5 && a.y < bottom(b) - 0.5 && bottom(a) > b.y + 0.5;
            return { ok: !overlap, got: "overlap" };
        }
        case "overlap": {
            const overlap =
                a.x < right(b) - 0.5 && right(a) > b.x + 0.5 && a.y < bottom(b) - 0.5 && bottom(a) > b.y + 0.5;
            return { ok: overlap, got: "apart" };
        }
    }
}

// ── Pseudo states ──────────────────────────────────────────────────────────────────────────────────

const STATE_CLASS: Readonly<Record<PseudoState, string>> = {
    hover: "__fm-hover",
    focus: "__fm-focus",
    "focus-visible": "__fm-focus-visible",
    active: "__fm-active",
    "focus-within": "__fm-focus-within",
};

/**
 * The stylesheet text with `:hover` and friends turned into classes, and hover-only media made universal.
 * A colon behind a backslash is part of a class name (Tailwind's `.md\:hover\:bg-sky-500`), not a
 * pseudo-class, and stays as it is.
 */
export function emulateStates(css: string): string {
    const swap = (pattern: RegExp, cls: string) => (text: string) =>
        text.replace(pattern, (found, escaped: string) => (escaped ? found : cls));
    return [
        swap(/(\\?):focus-visible/g, ".__fm-focus-visible"),
        swap(/(\\?):focus-within/g, ".__fm-focus-within"),
        swap(/(\\?):focus(?![-\w])/g, ".__fm-focus"),
        swap(/(\\?):hover(?![-\w])/g, ".__fm-hover"),
        swap(/(\\?):active(?![-\w])/g, ".__fm-active"),
    ].reduce((text, apply) => apply(text), css.replace(/\((?:any-)?hover:\s*hover\)/g, ALWAYS));
}

const ALWAYS = "(min-width: 0px)";
const NEVER = "(max-width: 0px)";

/**
 * The stylesheet text with the learner's own system settings taken out: dark mode and "reduce motion"
 * are graded as light and "no preference", and `em`/`rem` in a media query count 16px, whatever the
 * device says. Without this a correct answer fails on a phone that asks for less motion (its
 * `transition: none` rule applies), on a laptop in dark mode (its `dark:` colours apply) or in a
 * browser set to large text (Tailwind's `md:` at `48rem` moves from 768px to 960px). The preview itself
 * keeps following the real settings.
 */
export function neutralMedia(css: string): string {
    return css
        .replace(/@media[^{;]*\{/g, prelude =>
            prelude.replace(/(\d*\.?\d+)r?em\b/g, (_, value: string) => `${Number(value) * 16}px`),
        )
        .replace(/\(\s*prefers-reduced-motion\s*(?::\s*reduce\s*)?\)/g, NEVER)
        .replace(/\(\s*prefers-reduced-motion\s*:\s*no-preference\s*\)/g, ALWAYS)
        .replace(/\(\s*prefers-color-scheme\s*:\s*dark\s*\)/g, NEVER)
        .replace(/\(\s*prefers-color-scheme\s*:\s*light\s*\)/g, ALWAYS);
}

/** Runs `read` with every stylesheet of the frame rewritten by `rewrite`, and puts the text back. */
function withSheets<T>(frame: Frame, rewrite: (css: string) => string, read: () => T): T {
    const sheets = [...frame.doc.querySelectorAll("style")];
    const originals = sheets.map(sheet => sheet.textContent ?? "");
    const changed = originals.map(rewrite);
    sheets.forEach((sheet, index) => {
        if (changed[index] !== originals[index]) sheet.textContent = changed[index] ?? "";
    });
    try {
        return read();
    } finally {
        sheets.forEach((sheet, index) => {
            if (changed[index] !== originals[index]) sheet.textContent = originals[index] ?? "";
        });
    }
}

function withState<T>(frame: Frame, state: PseudoState, targets: Element[], read: () => T): T {
    const cls = STATE_CLASS[state];
    const marked: Element[] = [];
    for (const target of targets) {
        // Hover, active and focus-within also hold for every ancestor of the element.
        const chain = state === "focus" || state === "focus-visible" ? [target] : ancestorsAndSelf(target);
        for (const el of chain) {
            if (!el.classList.contains(cls)) {
                el.classList.add(cls);
                marked.push(el);
            }
        }
        if (state === "focus" || state === "focus-visible") {
            for (const el of ancestorsAndSelf(target).slice(1)) {
                if (!el.classList.contains(STATE_CLASS["focus-within"])) {
                    el.classList.add(STATE_CLASS["focus-within"]);
                    marked.push(el);
                }
            }
        }
    }
    // The focus-within marks above need removing by their own class.
    const touched = marked.map(el => [el, [...el.classList].filter(name => name.startsWith("__fm-"))] as const);
    try {
        return withSheets(frame, emulateStates, read);
    } finally {
        for (const [el, names] of touched) el.classList.remove(...names);
    }
}

function ancestorsAndSelf(el: Element): Element[] {
    const chain: Element[] = [];
    for (let node: Element | null = el; node; node = node.parentElement) chain.push(node);
    return chain;
}

// ── Evaluating one check ───────────────────────────────────────────────────────────────────────────

function pick(frame: Frame, sel: string, nth = 0): Element | CheckResult {
    const found = query(frame, sel);
    if (found === "bad-selector") return fail({ code: "selector", sel });
    const el = found[nth];
    return el ?? fail({ code: "missing", sel });
}

const isResult = (value: Element | CheckResult): value is CheckResult => !(value instanceof Element) && "ok" in value;

function parsePx(value: string): number {
    return Number.parseFloat(value);
}

export function evaluate(frame: Frame, check: Check): CheckResult {
    switch (check.kind) {
        case "exists": {
            const found = query(frame, check.sel);
            if (found === "bad-selector") return fail({ code: "selector", sel: check.sel });
            const min = check.min ?? 1;
            const max = check.max ?? null;
            if (found.length < min || (max !== null && found.length > max)) {
                return fail({ code: "count", sel: check.sel, got: found.length, min, max });
            }
            return PASS;
        }
        case "style":
            return atViewport(frame, check.at, () =>
                withoutMotion(frame, check.prop, () => {
                    const el = pick(frame, check.sel, check.nth);
                    if (isResult(el)) return el;
                    return styleFailure(frame, check.sel, check.prop, styleOf(frame, el, check.prop), check);
                }),
            );
        case "num":
            return atViewport(frame, check.at, () =>
                withoutMotion(frame, check.prop, () => {
                    const el = pick(frame, check.sel, check.nth);
                    if (isResult(el)) return el;
                    const raw = styleOf(frame, el, check.prop);
                    const got = parsePx(raw);
                    const want = describeNum(check.value);
                    // A keyword (`auto`, `normal`, `none`) is not a number: say what it is, not "NaN".
                    if (Number.isNaN(got)) {
                        return fail({
                            code: "style",
                            sel: check.sel,
                            prop: check.prop,
                            got: raw,
                            want: `${want}${unitOf(check.prop)}`,
                        });
                    }
                    if (numMatches(got, check.value)) return PASS;
                    return fail({ code: "num", sel: check.sel, prop: check.prop, got, want });
                }),
            );
        case "box":
            return atViewport(frame, check.at, () => {
                const el = pick(frame, check.sel, check.nth);
                if (isResult(el)) return el;
                const box = boxOf(frame, el);
                for (const [part, want] of [
                    ["x", check.x],
                    ["y", check.y],
                    ["w", check.w],
                    ["h", check.h],
                ] as const) {
                    if (want !== undefined && !numMatches(box[part], want)) {
                        return fail({
                            code: "box",
                            sel: check.sel,
                            part,
                            got: Math.round(box[part] * 10) / 10,
                            want: describeNum(want),
                        });
                    }
                }
                return PASS;
            });
        case "rel":
            return atViewport(frame, check.at, () => {
                const a = pick(frame, check.a, check.nth);
                if (isResult(a)) return a;
                const b = pick(frame, check.b);
                if (isResult(b)) return b;
                const outcome =
                    check.rel === "on-top"
                        ? withoutMotion(frame, "z-index", () => paintsOver(frame, a, b))
                        : relationHolds(check.rel, boxOf(frame, a), boxOf(frame, b), check.value);
                if (outcome.ok) return PASS;
                const measured = check.rel === "gap-x" || check.rel === "gap-y";
                return fail({
                    code: "rel",
                    a: check.a,
                    b: check.b,
                    rel: check.rel,
                    got: outcome.got,
                    ...(measured && check.value !== undefined ? { want: describeNum(check.value) } : {}),
                });
            });
        case "state":
            return atViewport(frame, check.at, () => {
                const el = pick(frame, check.sel, check.nth);
                if (isResult(el)) return el;
                return withState(frame, check.state, [el], () =>
                    withoutMotion(frame, check.prop, () => {
                        return styleFailure(
                            frame,
                            `${check.sel}:${check.state}`,
                            check.prop,
                            styleOf(frame, el, check.prop),
                            check,
                        );
                    }),
                );
            });
        case "class": {
            const el = pick(frame, check.sel, check.nth);
            if (isResult(el)) return el;
            const names = new Set(el.classList);
            for (const name of check.has ?? []) {
                if (!names.has(name)) return fail({ code: "class", sel: check.sel, class: name, has: false });
            }
            const [first] = check.anyOf ?? [];
            if (first !== undefined && !check.anyOf?.some(name => names.has(name))) {
                return fail({ code: "class", sel: check.sel, class: first, has: false });
            }
            for (const name of check.lacks ?? []) {
                if (names.has(name)) return fail({ code: "class", sel: check.sel, class: name, has: true });
            }
            return PASS;
        }
        case "attr": {
            const el = pick(frame, check.sel, check.nth);
            if (isResult(el)) return el;
            const got = el.getAttribute(check.attr);
            const allowed = wants(check.is);
            const ok = check.is === undefined ? got !== null : got !== null && allowed.includes(got);
            return ok
                ? PASS
                : fail({
                      code: "attr",
                      sel: check.sel,
                      attr: check.attr,
                      got,
                      want: check.is === undefined ? "*" : allowed.join(" | "),
                  });
        }
        case "text": {
            const el = pick(frame, check.sel, check.nth);
            if (isResult(el)) return el;
            const text = (el.textContent ?? "").toLowerCase();
            return text.includes(check.contains.toLowerCase())
                ? PASS
                : fail({ code: "text", sel: check.sel, contains: check.contains });
        }
        case "no-overflow-x":
            return atViewport(frame, check.at, () => {
                const root = frame.doc.documentElement;
                const width = root.clientWidth;
                const scroll = Math.max(root.scrollWidth, frame.doc.body.scrollWidth);
                return scroll <= width + 1 ? PASS : fail({ code: "overflow", got: scroll, max: width });
            });
        case "animated":
            return atViewport(frame, check.at, () => {
                const el = pick(frame, check.sel, check.nth);
                if (isResult(el)) return el;
                return animatedAt(frame, el, check);
            });
        case "name":
            return everyMatch(frame, check.sel, check.nth, el => {
                const got = accessibleName(el);
                const ok = got !== "" && (check.match === undefined || new RegExp(check.match, "i").test(got));
                return ok
                    ? null
                    : {
                          code: "name",
                          sel: check.sel,
                          got,
                          ...(check.want === undefined ? {} : { want: check.want }),
                      };
            });
        case "description":
            return everyMatch(frame, check.sel, check.nth, el => {
                const got = accessibleDescription(el);
                return new RegExp(check.match, "i").test(got)
                    ? null
                    : { code: "description", sel: check.sel, got, want: check.want };
            });
        case "label":
            return everyMatch(frame, check.sel, undefined, el =>
                hasVisibleLabel(el) ? null : { code: "label", sel: check.sel },
            );
        case "headings": {
            const problem = headingProblem(frame.doc);
            return problem ? fail({ code: "headings", ...problem }) : PASS;
        }
        case "contrast":
            return withoutMotion(frame, "color", () =>
                everyMatch(frame, check.sel, undefined, el => {
                    const outcome = contrastOf(el, toRgba);
                    if (typeof outcome === "string") return { code: "unreadable", sel: check.sel, why: outcome };
                    const min = check.min ?? (outcome.large ? 3 : 4.5);
                    // WCAG does not round up: 4.49 is not 4.5.
                    return outcome.ratio >= min
                        ? null
                        : { code: "contrast", sel: check.sel, got: Math.floor(outcome.ratio * 100) / 100, min };
                }),
            );
        case "focusable":
            return everyMatch(frame, check.sel, undefined, el =>
                isTabbable(el) ? null : { code: "focusable", sel: check.sel },
            );
        case "skip-link": {
            const first = firstTabbable(frame.doc);
            const main = frame.doc.querySelector("main");
            const href = first?.tagName === "A" ? (first.getAttribute("href") ?? "") : "";
            const target = href.startsWith("#") && href.length > 1 ? frame.doc.getElementById(href.slice(1)) : null;
            return main && target && main.contains(target) ? PASS : fail({ code: "skip-link" });
        }
    }
}

/** Runs `test` on every match (or the `nth` one) and reports the first that fails. */
function everyMatch(
    frame: Frame,
    sel: string,
    nth: number | undefined,
    test: (el: Element) => FailureKind | null,
): CheckResult {
    const found = query(frame, sel);
    if (found === "bad-selector") return fail({ code: "selector", sel });
    const picked = nth === undefined ? found : found.slice(nth, nth + 1);
    if (picked.length === 0) return fail({ code: "missing", sel });
    for (const [index, el] of picked.entries()) {
        const failure = test(el);
        if (failure) return fail(index > 0 ? { ...failure, nth: index + 1 } : failure);
    }
    return PASS;
}

/**
 * Starts the element's CSS animations again. One that runs once is gone from `getAnimations()` when it has
 * played, which in the preview happens long before "Check".
 */
function replay(frame: Frame, el: HTMLElement) {
    const inline = el.getAttribute("style");
    el.style.setProperty("animation-name", "none", "important");
    // Reading the style applies it, so putting the name back counts as a new animation.
    void frame.win.getComputedStyle(el).animationName;
    if (inline === null) el.removeAttribute("style");
    else el.setAttribute("style", inline);
}

/** The element's styles with its CSS animation stopped at `progress` of its first round. */
function animatedAt(frame: Frame, el: Element, check: Extract<Check, { kind: "animated" }>): CheckResult {
    replay(frame, el as HTMLElement);
    const animations = el.getAnimations().filter(animation => "animationName" in animation);
    // `animation-name` without its `@keyframes` makes no animation at all.
    if (animations.length === 0) return fail({ code: "still", sel: check.sel });
    const seen: string[] = [];
    for (const animation of animations) {
        const timing = animation.effect?.getComputedTiming();
        const duration = Number(timing?.duration ?? 0);
        if (!duration) continue;
        const before = animation.currentTime;
        const running = animation.playState === "running";
        animation.pause();
        // Just before the very end: at the end itself an animation without a fill mode is over.
        animation.currentTime = (timing?.delay ?? 0) + Math.min(check.progress * duration, duration - 0.001);
        try {
            for (const [prop, want] of Object.entries(check.values)) {
                const got = styleOf(frame, el, prop);
                if (equalsOne(frame, prop, got, [want]) || closeNumbers(got, want)) return PASS;
                seen.push(got);
            }
        } finally {
            animation.currentTime = before;
            if (running) animation.play();
        }
    }
    const [prop = "", want = ""] = Object.entries(check.values)[0] ?? [];
    return fail({ code: "frame", sel: check.sel, progress: check.progress, prop, got: seen[0] ?? "none", want });
}

/** The same numbers in the same units, within a hair: an animation is read a fraction off its keyframe. */
function closeNumbers(got: string, want: string): boolean {
    const split = (value: string) => value.split(/(-?\d*\.?\d+)/);
    const a = split(got);
    const b = split(want.toLowerCase());
    return (
        a.length === b.length &&
        a.every((part, i) => (i % 2 ? Math.abs(Number(part) - Number(b[i])) < 0.02 : part === b[i]))
    );
}

/** Runs every check against a mounted preview frame. A frame that is not ready fails them all as missing. */
export function runChecks(el: HTMLIFrameElement, checks: readonly Check[], base?: Viewport): CheckResult[] {
    const frame = frameOf(el);
    if (!frame) return checks.map(() => fail({ code: "missing", sel: "body" }));
    // Graded as light mode with motion allowed, so the learner's own system settings can not fail an answer.
    return withSheets(frame, neutralMedia, () =>
        checks.map(check => {
            try {
                // A check without its own size is laid out at the level's preview width.
                const result = atViewport(frame, base, () => evaluate(frame, check));
                if (result.ok) return result;
                const nth = "nth" in check ? (check.nth ?? 0) : 0;
                const at = "at" in check ? check.at?.width : undefined;
                return fail({
                    ...result.failure,
                    ...(nth > 0 ? { nth: nth + 1 } : {}),
                    ...(at !== undefined && at !== base?.width ? { at } : {}),
                    ...(check.say ? { say: check.say } : {}),
                });
            } catch {
                return fail({ code: "selector", sel: "?" });
            }
        }),
    );
}

export interface TaskResult {
    id: string;
    passed: boolean;
    /** The first failure of the task, for the message. */
    failure: Failure | null;
}

export function gradeTasks(
    el: HTMLIFrameElement,
    tasks: readonly { id: string; checks: readonly Check[] }[],
    base?: Viewport,
): TaskResult[] {
    return tasks.map(task => {
        const results = runChecks(el, task.checks, base);
        const first = results.find((result): result is { ok: false; failure: Failure } => !result.ok);
        return { id: task.id, passed: !first, failure: first?.failure ?? null };
    });
}
