// @vitest-environment node
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

/**
 * The palette is written as oklch in `theme.css`. This reads it back, converts to sRGB and checks the
 * pairs the UI actually uses against WCAG 2.1: normal text 4.5:1.
 */

function token(name: string): [number, number, number] {
    const css = readFileSync(new URL("../styles/theme.css", import.meta.url), "utf8");
    const match = new RegExp(`--color-${name}:\\s*oklch\\(([\\d.]+)\\s+([\\d.]+)\\s+([\\d.]+)\\)`).exec(css);
    if (!match) throw new Error(`token ${name} not found`);
    return oklchToRgb(Number(match[1]), Number(match[2]), Number(match[3]));
}

function oklchToRgb(l: number, c: number, h: number): [number, number, number] {
    const a = c * Math.cos((h * Math.PI) / 180);
    const b = c * Math.sin((h * Math.PI) / 180);
    const l1 = (l + 0.3963377774 * a + 0.2158037573 * b) ** 3;
    const m1 = (l - 0.1055613458 * a - 0.0638541728 * b) ** 3;
    const s1 = (l - 0.0894841775 * a - 1.291485548 * b) ** 3;
    const linear = [
        4.0767416621 * l1 - 3.3077115913 * m1 + 0.2309699292 * s1,
        -1.2684380046 * l1 + 2.6097574011 * m1 - 0.3413193965 * s1,
        -0.0041960863 * l1 - 0.7034186147 * m1 + 1.707614701 * s1,
    ];
    return linear.map(v => Math.min(1, Math.max(0, v))) as [number, number, number];
}

function luminance([r, g, b]: [number, number, number]): number {
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrast(a: string, b: string): number {
    const [hi, lo] = [luminance(token(a)), luminance(token(b))].sort((x, y) => y - x) as [number, number];
    return (hi + 0.05) / (lo + 0.05);
}

describe("the colour scheme", () => {
    const pairs: [string, string][] = [
        ["gm-ink", "gm-void"],
        ["gm-ink", "gm-night"],
        ["gm-ink", "gm-deep"],
        ["gm-ink-soft", "gm-night"],
        ["gm-ink-dim", "gm-night"],
        ["gm-ink-dim", "gm-void"],
        ["gm-void", "gm-cyan"],
        ["gm-void", "gm-lime"],
        ["gm-ink", "gm-grape"],
        ["gm-coral", "gm-night"],
        ["gm-gold", "gm-night"],
        ["gm-lime", "gm-night"],
        ["gm-cyan", "gm-night"],
    ];
    for (const [text, background] of pairs) {
        it(`${text} on ${background} clears 4.5:1`, () => {
            expect(contrast(text, background)).toBeGreaterThanOrEqual(4.5);
        });
    }
});
