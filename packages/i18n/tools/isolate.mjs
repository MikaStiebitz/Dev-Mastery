// @ts-check
/**
 * Calculations and measured values inside Persian sentences.
 *
 * In a right-to-left line "−3" is drawn as "3−", "5 V" as "V 5" and "2 · 3 = 6" backwards: signs and
 * spaces take the direction of the line, not of the number. Unicode has invisible marks for this
 * (LRI … PDI, "this part reads left to right"), and nobody should have to type them: `npm run i18n --
 * apply` sets them around every run that needs them. Code in backticks and formulas in `$…$` are drawn
 * as elements of their own and stay as they are.
 */

const LRI = "\u2066";
const PDI = "\u2069";
const ISOLATES = /[\u2066-\u2069]/g;

/** Between the Persian words: everything that is not of the Arabic script, its punctuation or an ornament. */
const RUN = /[^\p{Script=Arabic}\p{M}\u060c\u061b\u061f\u066a-\u066c\u200c\u00ab\u00bb\n]+/gu;
const VERBATIM = /`[^`]*`|(?<!\\)\$[^$]+(?<!\\)\$/g;
const WORD = /[\p{Script=Arabic}\p{M}\u200c]/u;
const PAIRS = { "(": ")", "[": "]" };

/**
 * Whether a run is drawn wrongly without marks: a number next to a letter, a sign or an operator, or
 * code that begins or ends with a sign ("/me", "$HOME", ".env", "C#", "main()").
 *
 * @param {string} run
 */
function flips(run) {
    if (!/[\dA-Za-z⟦{]/.test(run)) return false;
    // "3.5", "443", "HTTP", "SQL Mastery", "GET /users": one direction from end to end
    if (/^[\d.,:]*\d$/.test(run) || !/[\d⟦{]/.test(run))
        return /^[+\-−–±<>≤≥=≈~/\\$@#&_.]/.test(run) || /(?:[+\-−–±<>≤≥=≈°%!*/\\$#&_]|\(\)|\[\])$/.test(run);
    // A single placeholder is whatever it stands for
    return !/^(?:⟦\d+⟧|\{\w+\})$/.test(run);
}

/** ".env", "./run.sh": the dot is part of the name, not the end of a sentence. @param {string} run @param {string} before */
const isDotted = (run, before) => /^\.(?:[A-Za-z]|\.?\/)/.test(run) && /^[\s("'“«[]?$/.test(before);

/** How many more of one sign than of the other. @param {string} text @param {string} sign @param {string} other */
const surplus = (text, sign, other) => text.split(sign).length - text.split(other).length;

/** @param {string} segment text without code and formulas */
function isolateSegment(segment) {
    return segment.replace(RUN, (found, /** @type {number} */ offset) => {
        let start = 0;
        let end = found.length;
        // A slash or a dash right at a Persian word joins the two words and is drawn between them
        if (WORD.test(segment[offset - 1] ?? "") && /^[/\-–][^\d\s]/.test(found)) start += 1;
        if (WORD.test(segment[offset + end] ?? "") && /[^\d\s][/\-–]$/.test(found)) end -= 1;
        // What belongs to the sentence stays outside: spaces, its punctuation, brackets opened elsewhere, bold marks
        for (let moved = true; moved && start < end; ) {
            moved = false;
            const inner = found.slice(start, end);
            const first = inner[0] ?? "";
            const last = inner.at(-1) ?? "";
            const before = segment[offset + start - 1] ?? "";
            if (/[\s,;:!?."'”“*)\]…]/.test(first) && !/^\.\d/.test(inner) && !isDotted(inner, before)) {
                start += 1;
                moved = true;
            } else if (/[\s,;:!?."'”“*(\[…]/.test(last)) {
                end -= 1;
                moved = true;
            } else if (first in PAIRS && surplus(inner, first, PAIRS[/** @type {"("} */ (first)]) > 0) {
                start += 1;
                moved = true;
            } else if (
                (last === ")" && surplus(inner, ")", "(") > 0) ||
                (last === "]" && surplus(inner, "]", "[") > 0)
            ) {
                end -= 1;
                moved = true;
            } else if ((first === "(" && last === ")") || (first === "[" && last === "]")) {
                const body = inner.slice(1, -1).replace(/\(\)|\[\]/g, "");
                // "(5 V)": the brackets are the sentence's, "(2, 3)" and "[0, 1)" are the value's
                if (!/[,;]/.test(body) && !/[([]/.test(body)) {
                    start += 1;
                    end -= 1;
                    moved = true;
                }
            }
        }
        const run = found.slice(start, end);
        return flips(run) ? `${found.slice(0, start)}${LRI}${run}${PDI}${found.slice(end)}` : found;
    });
}

/** The translation with its left-to-right runs marked. Marks that are already there are set anew. @param {string} text */
export function isolateRuns(text) {
    const bare = text.replace(ISOLATES, "");
    if (!/\p{Script=Arabic}/u.test(bare)) return bare;
    let result = "";
    let at = 0;
    for (const match of bare.matchAll(VERBATIM)) {
        result += isolateSegment(bare.slice(at, match.index)) + match[0];
        at = match.index + match[0].length;
    }
    return result + isolateSegment(bare.slice(at));
}
