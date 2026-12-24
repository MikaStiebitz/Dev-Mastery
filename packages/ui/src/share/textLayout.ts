/**
 * Text layout for share cards, kept apart from the canvas so it can be tested with a fake ruler.
 *
 * `measure` returns the drawn width of a string in the current font. On a canvas that is
 * `ctx.measureText(text).width`; in a test it is any function with the same shape.
 */
export type Measure = (text: string) => number;

const ELLIPSIS = "…";

/**
 * The characters as a reader counts them: an emoji stays whole, and so does a Hindi letter with its
 * vowel sign, which would be drawn on a dotted circle when it is cut off.
 */
function characters(text: string): string[] {
    if (typeof Intl === "undefined" || !("Segmenter" in Intl)) return Array.from(text);
    return Array.from(new Intl.Segmenter(undefined, { granularity: "grapheme" }).segment(text), part => part.segment);
}

/** Cuts a single line down to `maxWidth`, ending it in an ellipsis if anything had to go. */
export function truncateToWidth(text: string, maxWidth: number, measure: Measure): string {
    if (measure(text) <= maxWidth) return text;
    const chars = characters(text);
    let low = 0;
    let high = chars.length;
    while (low < high) {
        const mid = Math.ceil((low + high) / 2);
        const candidate = chars.slice(0, mid).join("").trimEnd() + ELLIPSIS;
        if (measure(candidate) <= maxWidth) low = mid;
        else high = mid - 1;
    }
    return low === 0 ? ELLIPSIS : chars.slice(0, low).join("").trimEnd() + ELLIPSIS;
}

/**
 * Greedy word wrap into at most `maxLines`. A word wider than the line on its own is broken by
 * character, and whatever does not fit in the last line ends in an ellipsis rather than spilling.
 */
export function wrapLines(text: string, maxWidth: number, measure: Measure, maxLines: number): string[] {
    const words = text.trim().split(/\s+/).filter(Boolean);
    if (words.length === 0 || maxLines < 1) return [];

    const lines: string[] = [];
    let current = "";
    let index = 0;

    while (index < words.length) {
        const word = words[index]!;
        const candidate = current ? `${current} ${word}` : word;

        if (measure(candidate) <= maxWidth) {
            current = candidate;
            index++;
            continue;
        }

        if (!current) {
            // One word that is wider than the whole line: break it where it overflows.
            const chars = characters(word);
            let take = chars.length;
            while (take > 1 && measure(chars.slice(0, take).join("")) > maxWidth) take--;
            lines.push(chars.slice(0, take).join(""));
            words[index] = chars.slice(take).join("");
            if (!words[index]) index++;
        } else {
            lines.push(current);
            current = "";
        }

        if (lines.length === maxLines) break;
    }

    if (lines.length < maxLines && current) {
        lines.push(current);
        current = "";
    }

    const leftover = [current, ...words.slice(index)].filter(Boolean).join(" ");
    if (leftover && lines.length > 0) {
        const last = lines.length - 1;
        lines[last] = truncateToWidth(`${lines[last]} ${leftover}`, maxWidth, measure);
    }
    return lines;
}

export interface FittedText {
    size: number;
    lines: string[];
}

/**
 * The largest font size, from `maxSize` down to `minSize`, at which `text` fits in `maxLines`
 * without being cut. If even the smallest size needs cutting, the cut version at `minSize` wins.
 *
 * `measureAt(size)` returns a ruler for that size, so callers decide how a size becomes a font.
 */
export function fitText(
    text: string,
    maxWidth: number,
    maxLines: number,
    maxSize: number,
    minSize: number,
    measureAt: (size: number) => Measure,
): FittedText {
    const step = Math.max(1, Math.round((maxSize - minSize) / 24));
    for (let size = maxSize; size >= minSize; size -= step) {
        const measure = measureAt(size);
        const lines = wrapLines(text, maxWidth, measure, maxLines);
        // Fits only if nothing was cut and no word had to be broken in half to get there.
        if (lines.join(" ") === normalise(text) && lines.every(line => measure(line) <= maxWidth)) {
            return { size, lines };
        }
    }
    const measure = measureAt(minSize);
    return { size: minSize, lines: wrapLines(text, maxWidth, measure, maxLines) };
}

/**
 * A single line that may shrink a little before it is cut: `size` where it fits, down to three
 * quarters of it where a longer language needs the room.
 */
export function fitLine(
    text: string,
    maxWidth: number,
    size: number,
    measureAt: (size: number) => Measure,
): { size: number; text: string } {
    const fitted = fitText(text, maxWidth, 1, size, Math.ceil(size * 0.75), measureAt);
    return { size: fitted.size, text: fitted.lines[0] ?? "" };
}

function normalise(text: string): string {
    return text.trim().split(/\s+/).join(" ");
}

/** Scripts that need more line height than the Latin display face's tight 1.02. */
const TALL_SCRIPTS = /[֐-ࣿऀ-෿יִ-﻿]/;

export function needsTallLines(text: string): boolean {
    return TALL_SCRIPTS.test(text);
}
