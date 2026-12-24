import { isRightToLeft } from "@mastery/i18n/languages";

/**
 * Formulas inside sentences that run right to left. The browser orders "5 / 220 = 0.0227 A" in a
 * Persian sentence number by number from the right, which turns the division around. Invisible marks
 * around every formula, value and coordinate keep it in one piece from left to right; the marks also
 * survive in labels, tooltips and shared components, where an element could not go.
 */

const LTR_ISOLATE = "\u2066";
const AUTO_ISOLATE = "\u2068";
const END_ISOLATE = "\u2069";

/** The text without such marks: what goes to the clipboard. The Persian catalog already carries some. */
export const withoutMarks = (text: string): string => text.replace(/[\u2066-\u2069]/g, "");

/** Letters and punctuation of a right-to-left script. Its digits and number signs belong to the formulas. */
const RTL_TEXT = /((?![\u0660-\u066c\u06f0-\u06f9])[\u0590-\u08ff\ufb1d-\ufdff\ufe70-\ufefc])/;
const RTL_WORDS =
    /(?![\u0660-\u066c\u06f0-\u06f9])[\u0590-\u08ff\ufb1d-\ufdff\ufe70-\ufefc][\u0590-\u08ff\u200c\ufb1d-\ufdff\ufe70-\ufefc]*(?:[ _][\u0590-\u08ff\u200c\ufb1d-\ufdff\ufe70-\ufefc]+)*/g;

const CLOSING: Readonly<Record<string, string>> = { ")": "(", "]": "[", "}": "{" };

/** Brackets without their partner in the run belong to the sentence around it: "(U = 5 V یعنی". */
function unmatched(run: string): Set<number> {
    const open: number[] = [];
    const lone = new Set<number>();
    for (let index = 0; index < run.length; index += 1) {
        const ch = run[index]!;
        if ("([{".includes(ch)) open.push(index);
        else if (ch in CLOSING) {
            if (open.length > 0 && run[open[open.length - 1]!] === CLOSING[ch]) open.pop();
            else lone.add(index);
        }
    }
    for (const index of open) lone.add(index);
    return lone;
}

/** One stretch without right-to-left letters: the marks go around the formula, not around the punctuation. */
function isolateRun(run: string): string {
    const lone = unmatched(run);
    let start = 0;
    let end = run.length;
    // An operator at the edge ("ولتاژ = 5 V") joins the formula to a word, so it stays in the sentence.
    const outsideStart = (index: number) =>
        lone.has(index) ||
        /[\s.,:;!?"'«»„“”‘’…=≈≠<>≤≥·×÷/→←↔∥*%|]/.test(run[index]!) ||
        (/[+\-−–]/.test(run[index]!) && !/[\d.a-zA-Zα-ωΑ-Ω(√\u0660-\u0669\u06f0-\u06f9]/.test(run[index + 1] ?? ""));
    const outsideEnd = (index: number) =>
        lone.has(index) || /[\s.,:;!?"'«»„“”‘’=≈≠<>≤≥·×÷/→←↔∥*+\-−–]/.test(run[index]!);
    while (start < end && outsideStart(start) && !/^\|[^|]+\|/.test(run.slice(start))) start += 1;
    while (end > start && outsideEnd(end - 1)) end -= 1;
    const inner = run.slice(start, end);
    if (!/[\p{L}\p{N}]/u.test(inner)) return run;
    return `${run.slice(0, start)}${LTR_ISOLATE}${inner}${END_ISOLATE}${run.slice(end)}`;
}

/** Splits a stretch where a sentence or a list goes on: ". " and ", " outside of brackets. */
function pieces(run: string): string[] {
    const found: string[] = [];
    let depth = 0;
    let from = 0;
    for (let index = 0; index < run.length; index += 1) {
        const ch = run[index]!;
        if ("([{".includes(ch)) depth += 1;
        else if (ch in CLOSING) depth = Math.max(0, depth - 1);
        else if (depth === 0 && /[.,;:!?]/.test(ch) && /\s/.test(run[index + 1] ?? "")) {
            found.push(run.slice(from, index + 1));
            from = index + 1;
        }
    }
    found.push(run.slice(from));
    return found;
}

function isolatePlain(text: string): string {
    return text
        .split(RTL_TEXT)
        .map(part => (part === "" || RTL_TEXT.test(part) ? part : pieces(part).map(isolateRun).join("")))
        .join("");
}

/**
 * A text as it is shown in the language: unchanged where the page runs left to right. `code` in
 * backticks stays untouched, its element isolates it already. Marks from the catalog are set anew,
 * because filled-in values and the end of a sentence can fall between them.
 */
export function isolateFormulas(marked: string, language: string): string {
    if (!isRightToLeft(language)) return marked;
    const text = withoutMarks(marked);
    // Nothing but a formula or a value (or a sentence still in English): one piece
    if (!RTL_TEXT.test(text)) {
        return /[\p{L}\p{N}]/u.test(text) ? `${LTR_ISOLATE}${text}${END_ISOLATE}` : text;
    }
    return text
        .split(/(`[^`]+`|\*\*)/)
        .map((part, index) => (index % 2 === 1 ? part : isolatePlain(part)))
        .join("");
}

/**
 * The other way round, for a formula with words in it ("runtime ≈ capacity / current"): each word of
 * a right-to-left script stands for itself, so two of them around a "/" keep their places.
 */
export const isolateWords = (formula: string): string =>
    withoutMarks(formula).replace(RTL_WORDS, words => `${AUTO_ISOLATE}${words}${END_ISOLATE}`);
