import { latinDigits, slashAsPoint } from "@mastery/i18n/numbers";

/** Small colour and type maths for the rules page's tools. Pure, so it is unit-tested. */

/** A size in px as it was typed: any digits, "." or "," as the decimal sign, or the slash of "۲/۵". NaN when it is no number. */
export function parseSize(input: string): number {
    const text = latinDigits(slashAsPoint(input)).trim().replace(",", ".");
    return /^(\d+\.?\d*|\.\d+)$/.test(text) ? Number(text) : Number.NaN;
}

export function parseHex(input: string): [number, number, number] | null {
    const match = /^#?([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(latinDigits(input).trim());
    if (!match) return null;
    let hex = match[1]!;
    if (hex.length === 3) hex = [...hex].map(char => char + char).join("");
    const value = Number.parseInt(hex, 16);
    return [(value >> 16) & 255, (value >> 8) & 255, value & 255];
}

export function toHex(rgb: readonly [number, number, number]): string {
    return `#${rgb.map(value => value.toString(16).padStart(2, "0")).join("")}`;
}

function channel(value: number): number {
    const s = value / 255;
    return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
}

/** WCAG relative luminance, 0 (black) to 1 (white). */
export function luminance([r, g, b]: readonly [number, number, number]): number {
    return 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b);
}

/** WCAG contrast ratio, 1 to 21. */
export function contrastRatio(a: readonly [number, number, number], b: readonly [number, number, number]): number {
    const [light, dark] = [luminance(a), luminance(b)].sort((x, y) => y - x) as [number, number];
    return (light + 0.05) / (dark + 0.05);
}

export interface ContrastVerdict {
    ratio: number;
    /** Body text (WCAG AA 4.5, AAA 7). */
    aa: boolean;
    aaa: boolean;
    /** Large text and UI parts (AA 3, AAA 4.5). */
    aaLarge: boolean;
    aaaLarge: boolean;
}

export function judgeContrast(ratio: number): ContrastVerdict {
    // The ratio is compared rounded down to one decimal, as the WCAG tools do, never rounded up over a threshold.
    const floor = Math.floor(ratio * 10) / 10;
    return { ratio: floor, aa: floor >= 4.5, aaa: floor >= 7, aaLarge: floor >= 3, aaaLarge: floor >= 4.5 };
}

/**
 * `clamp()` for a size that grows linearly from `minSize` at `minWidth` to `maxSize` at `maxWidth` (all
 * in px; the result is in rem and vw, so it follows the user's font size too).
 */
export function fluidClamp(minSize: number, maxSize: number, minWidth: number, maxWidth: number): string | null {
    if (
        ![minSize, maxSize, minWidth, maxWidth].every(Number.isFinite) ||
        maxWidth <= minWidth ||
        minSize <= 0 ||
        maxSize < minSize
    )
        return null;
    const slope = (maxSize - minSize) / (maxWidth - minWidth);
    const intercept = minSize - slope * minWidth;
    const round = (value: number) => Math.round(value * 1000) / 1000;
    const rem = (px: number) => `${round(px / 16)}rem`;
    const middle = `${rem(intercept)} + ${round(slope * 100)}vw`;
    return `clamp(${rem(minSize)}, ${middle}, ${rem(maxSize)})`;
}
