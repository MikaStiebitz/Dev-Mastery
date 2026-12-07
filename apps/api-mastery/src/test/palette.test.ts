// @vitest-environment node
import { readFileSync } from "node:fs";
import path from "node:path";

import { oklchToRgb, readOklchToken } from "@mastery/ui/share/palette";
import { describe, expect, it } from "vitest";

const css = readFileSync(path.resolve(__dirname, "../styles/theme.css"), "utf8");

function luminance(token: string): number {
    const [r, g, b] = oklchToRgb(readOklchToken(css, token)).map(channel => {
        const c = channel / 255;
        return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
    }) as [number, number, number];
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrast(foreground: string, background: string): number {
    const [light, dark] = [luminance(foreground), luminance(background)].sort((a, b) => b - a) as [number, number];
    return (light + 0.05) / (dark + 0.05);
}

/** Text pairs the app really uses, with the WCAG AA ratio for body text (4.5). */
const PAIRS: [string, string][] = [
    ["ink", "night"],
    ["ink", "void"],
    ["ink-soft", "night"],
    ["ink-dim", "night"],
    ["ink-dim", "deep"],
    ["void", "cyan"],
    ["void", "lime"],
    ["void", "gold"],
    ["void", "coral"],
    ["ink", "grape"],
    ["cyan", "night"],
    ["lime", "night"],
    ["coral", "night"],
    ["gold", "night"],
];

describe("the Signal palette", () => {
    for (const [foreground, background] of PAIRS) {
        it(`${foreground} on ${background} meets AA`, () => {
            expect(contrast(`gm-${foreground}`, `gm-${background}`)).toBeGreaterThanOrEqual(4.5);
        });
    }
});
