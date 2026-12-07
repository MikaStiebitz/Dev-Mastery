import type { Localized } from "./types";

/** A text in both languages: `L("English", "Deutsch")`. */
export const L = (en: string, de: string): Localized => ({ en, de });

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
