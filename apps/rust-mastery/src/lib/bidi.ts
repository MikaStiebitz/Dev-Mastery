import { isRightToLeft } from "@mastery/i18n/languages";

/**
 * Code always runs from left to right. In a right-to-left language (Persian) two things need help:
 * code inside a sentence that is shown as plain characters, and the words of a comment inside code.
 */

const START = "\u2066";
const END = "\u2069";

/** Code, a date or an id that keeps its own order inside a sentence, in an image or in a plain string. */
export const isolate = (text: string, language: string): string =>
    isRightToLeft(language) ? `${START}${text}${END}` : text;

/** A text that shows its backticks: the code between them keeps its own order. */
export const isolateCode = (text: string, language: string): string =>
    text.replace(/`[^`]+`/g, code => isolate(code, language));

/** A text whose `code` cannot be shown as a chip: without the backticks, in its own order. */
export const plainCode = (text: string, language: string): string =>
    text.replace(/`([^`]+)`/g, (_match, code: string) => isolate(code, language));

const RIGHT_TO_LEFT = /[\u0590-\u08ff\ufb1d-\ufdff\ufe70-\ufefc]/;

/**
 * Splits a comment into what stands left to right (the slashes, an error code) and its words, when
 * those are written from right to left. Null for every other comment.
 */
export function rightToLeftComment(comment: string): { code: string; words: string } | null {
    const [, code, words] = /^(.*\/\/\s*(?:error\[E\d+\]:\s*)?)(.*)$/.exec(comment) ?? [];
    return code !== undefined && words && RIGHT_TO_LEFT.test(words) ? { code, words } : null;
}
