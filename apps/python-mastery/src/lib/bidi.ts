import { isRightToLeft } from "@mastery/i18n/languages";

/**
 * Code always runs from left to right. In a right-to-left language (Persian) two things need help:
 * code inside a sentence that is shown as plain characters, and the words of a comment inside code.
 */

const START = "\u2066";
const END = "\u2069";

/** Code, a date or an id that keeps its own order inside a sentence, on a canvas or in a plain string. */
export const isolate = (text: string, language: string): string =>
    isRightToLeft(language) ? `${START}${text}${END}` : text;

/** A text whose `code` cannot be shown as a chip: without the backticks, in its own order. */
export const plainCode = (text: string, language: string): string =>
    text.replace(/`([^`]+)`/g, (_match, code: string) => isolate(code, language));

const RIGHT_TO_LEFT = /[\u0590-\u08ff\ufb1d-\ufdff\ufe70-\ufefc]/;
/** Everything up to a comment's words: code and strings (a # in a string starts no comment), then the #. */
const COMMENT = /^(?:"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|[^#"'])*#+\s*/;
/** `compare(a, b) -> ` or `summarize(text): `, the code some comments start with. */
const SIGNATURE = /^[\w.]+\([^)]*\)(?:: | -> )/;

/** Where the words of a line's comment start, when they are written from right to left. */
export function rightToLeftComment(line: string): number | null {
    const before = COMMENT.exec(line)?.[0].length;
    if (before === undefined || !RIGHT_TO_LEFT.test(line.slice(before))) return null;
    const signature = SIGNATURE.exec(line.slice(before))?.[0] ?? "";
    return before + (RIGHT_TO_LEFT.test(signature) ? 0 : signature.length);
}
