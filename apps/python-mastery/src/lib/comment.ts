import { commentWords } from "@mastery/i18n/bidi";

/**
 * Everything up to a comment's words: code and strings (a # in a string starts no comment), the # and
 * the code some comments begin with, `compare(a, b) -> ` or `summarize(text): `.
 */
const CODE = /^(?:"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|[^#"'])*#+\s*(?:[\w.]+\([\x20-\x28\x2a-\x7e]*\)(?:: | -> ))?/;

/** Where the words of a line's comment start, when they are written from right to left. */
export const rightToLeftComment = (line: string): number | null => commentWords(line, CODE);
