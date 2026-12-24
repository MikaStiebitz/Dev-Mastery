import { L, type Localized, type Message } from "@mastery/i18n/text";

/** Code as written: backslashes (`\n`) stay what they are. */
export const r = String.raw;

/**
 * Trims the blank first line and the trailing newline of a template, so code reads naturally, and
 * turns § into a backtick: compiler messages are full of backticks, which a template cannot hold.
 */
export function code(text: string): string {
    return text
        .replace(/^\n/, "")
        .replace(/\n\s*$/, "")
        .replaceAll("§", "`");
}

/**
 * A program whose comments are texts, `` program`let t = s; // ${L("moved", "verschoben")}` ``: the
 * code is the same in every language, only the words after `//` change (`programText` reads it).
 */
export function program(template: TemplateStringsArray, ...comments: Localized[]): Message {
    return { strings: code(template.raw.join("\0")).split("\0"), values: comments };
}

export { L };
