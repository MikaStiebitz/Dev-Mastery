import { L as makeText, type Localized, type Message } from "@mastery/i18n/text";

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

/**
 * A name of this module's own, not a re-export: bundled with the content, a call is then a short `n(…)`
 * and not `(0, module.L)(…)`, more than a thousand times on every page.
 */
export const L = makeText;
