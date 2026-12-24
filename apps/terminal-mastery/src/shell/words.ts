import { hasRightToLeft, withoutMarks } from "@mastery/i18n/bidi";
import { localize, type Localized } from "@mastery/i18n/text";

import type { World } from "./types";

/**
 * What the terminal says in the learner's language: the descriptions in `man` and `--help`, and the
 * notes about what this practice shell does not do. What a real Linux prints (error messages, headings,
 * dates) stays English, because that is what the learner will meet on a real machine.
 *
 * The lines of a terminal run left to right. Unicode marks (RLI … PDI) keep a Persian sentence in its
 * own order inside such a line.
 */
export function say(world: World, text: string | Localized): string {
    if (typeof text === "string") return text;
    const shown = localize(text, world.language);
    return hasRightToLeft(shown) ? `\u2067${shown}\u2069` : withoutMarks(shown);
}
