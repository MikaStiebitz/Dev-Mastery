import { ALL_LANGUAGES } from "@mastery/i18n/languages";
import { localDecimal } from "@mastery/i18n/numbers";
import { L as makeText, m as makeMessage, same } from "@mastery/i18n/text";
import { formatNumber, gcd } from "~/lib/check";
import type { Rng } from "~/lib/math/random";

import type { ChoiceOption, Localized, Task, TaskGenerator, Text } from "./types";

/** A generator: `gen("t1", rng => ({ kind: "number", ... }))`. */
export function gen(id: string, make: (rng: Rng) => Omit<Task, "id">): TaskGenerator {
    return { id, gen: make };
}

/** A number for math text: no float noise. Languages with a decimal comma get it when rendered. */
export function num(value: number): string {
    return formatNumber(value);
}

/** A number that stands outside a formula, as an answer option does: "7.5", or "7,5" where that is written. */
export function decimal(value: string): Localized {
    const others = ALL_LANGUAGES.map(language => [language, localDecimal(value, language)]);
    return { ...Object.fromEntries(others), en: value, de: localDecimal(value, "de") };
}

/** A percentage that stands outside a formula: "70 %", and "70%", "%70" or "۷۰٪" where that is written. */
export function percent(value: number): Localized {
    const sign = value < 0 ? "−" : "";
    const size = String(Math.abs(value));
    const persian = size.replace(/\d/g, digit => "۰۱۲۳۴۵۶۷۸۹"[Number(digit)]!);
    const spaced = `${sign}${size} %`;
    return {
        en: spaced,
        de: spaced,
        es: spaced,
        hi: spaced,
        "pt-BR": `${sign}${size}%`,
        tr: `${sign}%${size}`,
        fa: `${sign}${persian}٪`,
    };
}

/** A number with its sign for the middle of a sum: "+ 3", "- 3". */
export function signed(value: number): string {
    return value < 0 ? `- ${num(-value)}` : `+ ${num(value)}`;
}

/** A number in brackets when negative: (-3). */
export function paren(value: number): string {
    return value < 0 ? `(${num(value)})` : num(value);
}

/** p/q reduced, as [p, q] with q > 0. */
export function reduce(p: number, q: number): [number, number] {
    const divisor = gcd(p, q) || 1;
    const sign = q < 0 ? -1 : 1;
    return [(sign * p) / divisor, (sign * q) / divisor];
}

/** p/q reduced, typed: "3/4", "-2", "5". */
export function fracInput(p: number, q: number): string {
    const [a, b] = reduce(p, q);
    return b === 1 ? String(a) : `${a}/${b}`;
}

/** p/q reduced, in LaTeX: \frac{3}{4}, -\frac{1}{2}, 5. */
export function fracTex(p: number, q: number): string {
    const [a, b] = reduce(p, q);
    if (b === 1) return String(a);
    return `${a < 0 ? "-" : ""}\\frac{${Math.abs(a)}}{${b}}`;
}

/** p/q as it stands and, when that is not the same, reduced: "\frac{4}{6} = \frac{2}{3}", or just "\frac{3}{4}". */
export function fracSteps(p: number, q: number): string {
    const raw = `${p < 0 !== q < 0 && p !== 0 ? "-" : ""}\\frac{${Math.abs(p)}}{${Math.abs(q)}}`;
    const reduced = fracTex(p, q);
    return raw === reduced ? raw : `${raw} = ${reduced}`;
}

/**
 * A polynomial from its coefficients, highest power first: [2, -3, 1] → "2x^2 - 3x + 1". With
 * `input` it is written the way the parser reads it (2x^2-3x+1), otherwise as LaTeX.
 */
export function poly(coefficients: readonly number[], variable = "x", input = false): string {
    const degree = coefficients.length - 1;
    const parts: string[] = [];
    coefficients.forEach((coefficient, index) => {
        if (coefficient === 0) return;
        const power = degree - index;
        const magnitude = Math.abs(coefficient);
        const body =
            power === 0
                ? num(magnitude)
                : `${magnitude === 1 ? "" : num(magnitude)}${input && magnitude !== 1 ? "*" : ""}${variable}${
                      power === 1 ? "" : input ? `^${power}` : `^{${power}}`
                  }`;
        if (parts.length === 0) parts.push(coefficient < 0 ? `-${body}` : body);
        else parts.push(coefficient < 0 ? `- ${body}` : `+ ${body}`);
    });
    if (parts.length === 0) return "0";
    return input ? parts.join("").replace(/\s+/g, "") : parts.join(" ");
}

/** The coefficients of a product of polynomials. */
export function polyMul(a: readonly number[], b: readonly number[]): number[] {
    const result = new Array<number>(a.length + b.length - 1).fill(0);
    a.forEach((x, i) => b.forEach((y, j) => (result[i + j] = (result[i + j] ?? 0) + x * y)));
    return result;
}

/** The value of a polynomial (highest power first) at x. */
export function polyAt(coefficients: readonly number[], x: number): number {
    return coefficients.reduce((sum, coefficient) => sum * x + coefficient, 0);
}

/** The derivative's coefficients. */
export function polyDiff(coefficients: readonly number[]): number[] {
    const degree = coefficients.length - 1;
    return coefficients.slice(0, -1).map((coefficient, index) => coefficient * (degree - index));
}

/**
 * Multiple-choice options in random order: the right one and distinct wrong ones (duplicates of the
 * right answer or of each other are dropped, so a generator never shows two equal options).
 */
export function choices(
    rng: Rng,
    correct: Text,
    wrong: readonly (Text | { label: Text; why?: Localized })[],
    max = 4,
): ChoiceOption[] {
    const key = (text: Text) => (typeof text === "string" ? text : JSON.stringify([text.en, text.de]));
    const seen = new Set([key(correct)]);
    const options: ChoiceOption[] = [{ label: correct, correct: true }];
    for (const entry of wrong) {
        const option = typeof entry === "object" && "label" in entry ? entry : { label: entry as Text };
        if (seen.has(key(option.label))) continue;
        seen.add(key(option.label));
        options.push(option.why ? { label: option.label, why: option.why } : { label: option.label });
        if (options.length >= max) break;
    }
    return rng.shuffle(options);
}

/** Fixed options in a fixed order (no generator): mark the right one with `correct: true`. */
export const opt = (label: Text, correct = false, why?: Localized): ChoiceOption =>
    correct ? { label, correct: true } : why ? { label, why } : { label };

/** Rounds to `digits` decimals. */
export function round(value: number, digits = 2): number {
    const factor = 10 ** digits;
    return Math.round(value * factor) / factor;
}

/** A few distinct whole numbers near `value`, as distractors. */
export function near(rng: Rng, value: number, spread = 3, count = 3): number[] {
    const result = new Set<number>();
    for (let attempt = 0; result.size < count && attempt < 100; attempt += 1) {
        const candidate = value + rng.nonzero(-spread, spread);
        if (candidate !== value) result.add(candidate);
    }
    return [...result];
}

/**
 * Names of this module's own, not a re-export: bundled with the content, a call is then a short `n(…)`
 * and not `(0, module.L)(…)`, several thousand times.
 */
export const L = makeText;
export const m = makeMessage;
export { same };
