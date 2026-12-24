import type { FigureItem, Localized, Pt, QuickCheck, Text, Tone, WorkedExample } from "../types";

export { L, m, percent } from "../build";

/** A number for a formula: rounded, without trailing zeros (the decimal comma is added when shown). */
export function r(value: number, digits = 2): string {
    const rounded = Number(value.toFixed(digits));
    return String(Object.is(rounded, -0) ? 0 : rounded);
}

/** A number in brackets when it is negative: 3 · (−2). */
export function br(value: number, digits = 2): string {
    return value < 0 ? `(${r(value, digits)})` : r(value, digits);
}

/** "+ 3" or "- 3": a term appended to a sum. */
export function plus(value: number, digits = 2): string {
    return value < 0 ? `- ${r(-value, digits)}` : `+ ${r(value, digits)}`;
}

export function ex(title: Localized, ...steps: Localized[]): WorkedExample {
    return { title, steps };
}

type Option = QuickCheck["options"][number];

export const yes = (label: Text, why: Localized): Option => ({ label, correct: true, why });
export const no = (label: Text, why: Localized): Option => ({ label, why });

export function ask(question: Localized, ...options: Option[]): QuickCheck {
    return { question, options };
}

/** A filled rectangle with corners (x0, y0) and (x1, y1). */
export function rect(x0: number, y0: number, x1: number, y1: number, tone: Tone = "cyan", fill = true): FigureItem {
    return {
        kind: "polygon",
        points: [
            [x0, y0],
            [x1, y0],
            [x1, y1],
            [x0, y1],
        ],
        tone,
        fill,
    };
}

export const seg = (from: Pt, to: Pt, tone: Tone = "ink", dashed = false, label?: Text): FigureItem => ({
    kind: "segment",
    from,
    to,
    tone,
    dashed,
    label,
});

export const dot = (at: Pt, tone: Tone = "cyan", label?: Text, hollow = false): FigureItem => ({
    kind: "point",
    at,
    tone,
    label,
    hollow,
});

export const txt = (at: Pt, text: Text, tone: Tone = "ink"): FigureItem => ({ kind: "text", at, text, tone });

export const arrow = (from: Pt, to: Pt, tone: Tone = "gold", label?: Text): FigureItem => ({
    kind: "vector",
    from,
    to,
    tone,
    label,
});

/** A number line from `from` to `to` on y = 0 with a tick and a number every `step`. */
export function numberLine(from: number, to: number, step = 1, labelEvery = 1): FigureItem[] {
    const items: FigureItem[] = [seg([from, 0], [to, 0], "ink")];
    const size = (to - from) / 60;
    for (let value = from, index = 0; value <= to + 1e-9; value += step, index += 1) {
        const major = index % labelEvery === 0;
        items.push(seg([value, major ? -size * 1.6 : -size], [value, major ? size * 1.6 : size], "ink"));
        if (major) items.push(txt([value, -size * 5], r(value), "ink"));
    }
    return items;
}

export function gcd(a: number, b: number): number {
    let [x, y] = [Math.abs(a), Math.abs(b)];
    while (y) [x, y] = [y, x % y];
    return x;
}

/** p/q as LaTeX: reduced when `reduce` is set, a whole number when the denominator is 1. */
export function fr(p: number, q: number, reduce = true): string {
    const g = reduce ? gcd(p, q) || 1 : 1;
    const [n, d] = [p / g, q / g];
    if (d === 1) return String(n);
    return `${n < 0 ? "-" : ""}\\frac{${Math.abs(n)}}{${d}}`;
}

/** A bar from x0 to x1 cut into `parts` equal pieces, the first `filled` of them coloured. */
export function bar(
    x0: number,
    x1: number,
    y: number,
    height: number,
    parts: number,
    filled: number,
    tone: Tone = "cyan",
): FigureItem[] {
    const width = (x1 - x0) / parts;
    const items: FigureItem[] = [];
    for (let index = 0; index < parts; index += 1) {
        items.push(
            rect(
                x0 + index * width,
                y,
                x0 + (index + 1) * width,
                y + height,
                index < filled ? tone : "ink",
                index < filled,
            ),
        );
    }
    return items;
}

export function dist(a: Pt, b: Pt): number {
    return Math.hypot(a[0] - b[0], a[1] - b[1]);
}

/** The angle at `at` between the rays to `a` and `b`, in degrees (0 when a ray has no length). */
export function angleDeg(at: Pt, a: Pt, b: Pt): number {
    const u = [a[0] - at[0], a[1] - at[1]] as const;
    const w = [b[0] - at[0], b[1] - at[1]] as const;
    const lengths = Math.hypot(...u) * Math.hypot(...w);
    if (lengths === 0) return 0;
    const cosine = Math.min(1, Math.max(-1, (u[0] * w[0] + u[1] * w[1]) / lengths));
    return (Math.acos(cosine) * 180) / Math.PI;
}

/** The area of the triangle ABC (0 when the points lie on a line). */
export function triangleArea(a: Pt, b: Pt, c: Pt): number {
    return Math.abs((b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1])) / 2;
}

export const poly = (
    points: readonly Pt[],
    tone: Tone = "cyan",
    fill = true,
    labels?: readonly string[],
): FigureItem => ({
    kind: "polygon",
    points,
    tone,
    fill,
    labels,
});

export const circle = (center: Pt, radius: number, tone: Tone = "cyan", fill = false): FigureItem => ({
    kind: "circle",
    center,
    r: radius,
    tone,
    fill,
});

export const fn = (
    expr: string,
    tone: Tone = "cyan",
    dashed = false,
    domain?: readonly [number, number],
): FigureItem => ({
    kind: "fn",
    expr,
    tone,
    dashed,
    domain,
});
