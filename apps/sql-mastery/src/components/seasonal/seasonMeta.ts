import { BookOpenCheck, GraduationCap, Table2, type LucideIcon } from "lucide-react";

import type { Translate } from "~/contexts/LanguageContext";
import {
    formatCount,
    formatEventDate,
    lastDayOf,
    paperAgeAt,
    type LimitedThemeId,
    type LiveEvent,
    type SeasonalEventId,
} from "~/lib/seasonalEvents";

/** One icon per event, from the same family as the rest of the app's. */
export const SEASON_ICONS: Record<SeasonalEventId, LucideIcon> = {
    "codd-week": Table2,
    "back-to-schema": GraduationCap,
    "year-end-close": BookOpenCheck,
};

/**
 * What each limited theme is previewed in: its base, main and signature colour, as written in
 * styles/seasonal.css. The shop page's swatches take these (ShopPage.tsx spreads them in).
 */
export const LIMITED_SWATCHES: Record<LimitedThemeId, readonly [string, string, string]> = {
    relation: ["oklch(0.16 0.02 12)", "oklch(0.5 0.14 5)", "oklch(0.8 0.13 8)"],
    blueprint: ["oklch(0.22 0.08 255)", "oklch(0.46 0.16 252)", "oklch(0.93 0.07 205)"],
    ledger: ["oklch(0.15 0.03 175)", "oklch(0.44 0.09 172)", "oklch(0.82 0.12 85)"],
};

export const eventName = (t: Translate, id: SeasonalEventId) => t(`season.${id}.name`);

export const themeName = (t: Translate, id: LimitedThemeId) => t(`shop.item.${id}.name`);

/** The event's pitch, with its last day (and for Codd Week the paper's age) filled in. */
export function eventPitch(t: Translate, live: LiveEvent, language: string): string {
    return t(`season.${live.event.id}.pitch`, {
        end: formatEventDate(lastDayOf(live.window), language),
        age: formatCount(paperAgeAt(live.window), language),
    });
}
