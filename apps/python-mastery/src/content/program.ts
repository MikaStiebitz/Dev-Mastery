import { withoutMarks } from "@mastery/i18n/bidi";
import { localize, type Localized, type Message } from "@mastery/i18n/text";

/**
 * A program the learner starts from: fixed code with texts in it, written with the tag `m`.
 *
 *     m`# ${L("Read a whole number.", "Lies eine ganze Zahl.")}\nn = int(input())\n`
 *
 * Only a comment or the words inside a "string" are texts, so no translation can break the code.
 * Backticks mark what a comment must quote unchanged (`"even"`): the catalog check compares them, and
 * they are not shown.
 */
export type Program = string | Message;

/** The program with its comments and prompts in the language. */
export function programText(program: Program, language: string): string {
    if (typeof program === "string") return program;
    const { strings, values } = program;
    return strings.reduce((code, part, index) => {
        const value = values[index - 1]!;
        if (typeof value !== "object") return code + String(value) + part;
        const words = wordsOf(value, language);
        // After an odd number of quotes on its line the text stands inside a string: it must not end it
        const quotes = code.slice(code.lastIndexOf("\n") + 1).split('"').length - 1;
        return code + (quotes % 2 === 1 ? words.replace(/["\\]/g, "\\$&") : words) + part;
    });
}

/** One line of plain words: a line break would turn the rest of a comment into code. */
const wordsOf = (text: Localized, language: string): string =>
    withoutMarks(localize(text, language))
        .replaceAll("`", "")
        .replace(/\s*\n\s*/g, " ");
