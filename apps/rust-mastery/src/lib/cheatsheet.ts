import type { CheatGroup } from "@mastery/app/cheatsheet";
import { localize, type Localized } from "@mastery/i18n/text";

import { isolate, plainCode } from "./bidi";

/**
 * The cheat sheet as its page shows it: the shared page prints a text as plain characters, so the
 * backticks around code go, and in a right-to-left language the code keeps its own order.
 */
export function shownCheatSheet(groups: readonly CheatGroup[], language: string): CheatGroup[] {
    const shown = (text: Localized): Localized => ({
        en: plainCode(text.en, "en"),
        de: plainCode(text.de, "de"),
        [language]: text.same ? isolate(text.en, language) : plainCode(localize(text, language), language),
    });
    return groups.map(group => ({
        ...group,
        entries: group.entries.map(entry => ({
            ...entry,
            summary: shown(entry.summary),
            parts: entry.parts?.map(([label, meaning]) => [label, shown(meaning)] as const),
            examples: entry.examples.map(([code, description]) => [code, shown(description)] as const),
        })),
    }));
}
