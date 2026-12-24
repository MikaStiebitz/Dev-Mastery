import { withoutMarks } from "@mastery/i18n/bidi";
import { localize, type Localized, type Message } from "@mastery/i18n/text";

/** A program to show: fixed code, or fixed code with translated comments (`program` in build.ts). */
export type Program = string | Message;

/** The program with its comments in the language. */
export function programText(program: Program, language: string): string {
    if (typeof program === "string") return program;
    const { strings, values } = program;
    return strings.reduce((code, part, index) => {
        const value = values[index - 1]!;
        return code + (typeof value === "object" ? comment(value, language) : String(value)) + part;
    });
}

/** One line: a line break would turn the rest of a comment into code. */
const comment = (text: Localized, language: string): string =>
    withoutMarks(localize(text, language)).replace(/\s*\n\s*/g, " ");
