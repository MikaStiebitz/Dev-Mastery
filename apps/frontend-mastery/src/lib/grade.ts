import type { Check, Num, PseudoState, Relation, Viewport } from "~/content/types";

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
export type Failure =
    | { code: "missing"; sel: string }
    | { code: "count"; sel: string; got: number; min: number; max: number | null }
    | { code: "style"; sel: string; prop: string; got: string; want: string }
    | { code: "num"; sel: string; prop: string; got: number; want: string }
    | { code: "box"; sel: string; part: string; got: number; want: string }
    | { code: "rel"; a: string; b: string; rel: Relation; got: string }
    | { code: "class"; sel: string; class: string; has: boolean }
    | { code: "attr"; sel: string; attr: string; got: string | null; want: string }
    | { code: "text"; sel: string; contains: string }
    | { code: "overflow"; got: number; max: number }
    | { code: "selector"; sel: string };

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
    if ("approx" in want) return `${want.approx} ±${want.tol ?? DEFAULT_TOL}`;
    if (want.min !== undefined && want.max !== undefined) return `${want.min} – ${want.max}`;
    if (want.min !== undefined) return `≥ ${want.min}`;
    return `≤ ${want.max ?? "?"}`;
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

function styleMatches(
    frame: Frame,
    prop: string,
    got: string,
    is: string | readonly string[] | undefined,
    match: string | undefined,
): boolean {
    if (match !== undefined) return new RegExp(match, "i").test(got);
    if (PLAIN_COLOR.test(prop)) return wants(is).some(candidate => colorsEqual(candidate, got));
    return wants(is).some(candidate => normalise(frame, prop, candidate) === got || candidate.toLowerCase() === got);
}

function describeWant(is: string | readonly string[] | undefined, match: string | undefined): string {
    if (match !== undefined) return `/${match}/`;
    return wants(is).join(" | ");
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

/** The stylesheet text with `:hover` and friends turned into classes, and hover-only media made universal. */
export function emulateStates(css: string): string {
    return css
        .replace(/\((?:any-)?hover:\s*hover\)/g, "(min-width: 0px)")
        .replace(/:focus-visible/g, ".__fm-focus-visible")
        .replace(/:focus-within/g, ".__fm-focus-within")
        .replace(/:focus(?![-\w])/g, ".__fm-focus")
        .replace(/:hover(?![-\w])/g, ".__fm-hover")
        .replace(/:active(?![-\w])/g, ".__fm-active");
}

function withState<T>(frame: Frame, state: PseudoState, targets: Element[], read: () => T): T {
    const sheets = [...frame.doc.querySelectorAll("style")];
    const originals = sheets.map(sheet => sheet.textContent ?? "");
    sheets.forEach((sheet, index) => {
        sheet.textContent = emulateStates(originals[index] ?? "");
    });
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
        return read();
    } finally {
        for (const [el, names] of touched) el.classList.remove(...names);
        sheets.forEach((sheet, index) => {
            sheet.textContent = originals[index] ?? "";
        });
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
                    const got = styleOf(frame, el, check.prop);
                    if (styleMatches(frame, check.prop, got, check.is, check.match)) return PASS;
                    return fail({
                        code: "style",
                        sel: check.sel,
                        prop: check.prop,
                        got,
                        want: describeWant(check.is, check.match),
                    });
                }),
            );
        case "num":
            return atViewport(frame, check.at, () =>
                withoutMotion(frame, check.prop, () => {
                    const el = pick(frame, check.sel, check.nth);
                    if (isResult(el)) return el;
                    const got = parsePx(styleOf(frame, el, check.prop));
                    if (!Number.isNaN(got) && numMatches(got, check.value)) return PASS;
                    return fail({ code: "num", sel: check.sel, prop: check.prop, got, want: describeNum(check.value) });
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
                const outcome = relationHolds(check.rel, boxOf(frame, a), boxOf(frame, b), check.value);
                return outcome.ok
                    ? PASS
                    : fail({ code: "rel", a: check.a, b: check.b, rel: check.rel, got: outcome.got });
            });
        case "state":
            return atViewport(frame, check.at, () => {
                const el = pick(frame, check.sel, check.nth);
                if (isResult(el)) return el;
                return withState(frame, check.state, [el], () =>
                    withoutMotion(frame, check.prop, () => {
                        const got = styleOf(frame, el, check.prop);
                        if (styleMatches(frame, check.prop, got, check.is, check.match)) return PASS;
                        return fail({
                            code: "style",
                            sel: `${check.sel}:${check.state}`,
                            prop: check.prop,
                            got,
                            want: describeWant(check.is, check.match),
                        });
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
    }
}

/** Runs every check against a mounted preview frame. A frame that is not ready fails them all as missing. */
export function runChecks(el: HTMLIFrameElement, checks: readonly Check[], base?: Viewport): CheckResult[] {
    const frame = frameOf(el);
    if (!frame) return checks.map(() => fail({ code: "missing", sel: "body" }));
    return checks.map(check => {
        try {
            // A check without its own size is laid out at the level's preview width.
            return atViewport(frame, base, () => evaluate(frame, check));
        } catch {
            return fail({ code: "selector", sel: "?" });
        }
    });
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
