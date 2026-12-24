import { isRightToLeft } from "@mastery/i18n/languages";
import { localize, type Localized } from "@mastery/i18n/text";

import type { World } from "./types";

/**
 * What the terminal says in the learner's language: the descriptions in `man` and `--help`, and the
 * notes about what this practice shell does not do. What a real Linux prints (error messages, headings,
 * dates) stays English, because that is what the learner will meet on a real machine.
 *
 * The lines of a terminal run left to right. The Unicode marks (RLI, LRI, PDI) keep a Persian sentence
 * in its own order inside such a line, and an option such as `-f` in order inside a Persian sentence.
 */
export function say(world: World, text: string | Localized): string {
    if (typeof text === "string") return text;
    const shown = localize(text, world.language);
    return isRightToLeft(world.language) && shown !== text.en ? `\u2067${shown}\u2069` : shown;
}

/** An option or a piece of code as a value inside a text for `say`. */
export const code = (world: World, value: string): string =>
    isRightToLeft(world.language) ? `\u2066${value}\u2069` : value;
