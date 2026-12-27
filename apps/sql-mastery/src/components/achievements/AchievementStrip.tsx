"use client";

import { useI18n } from "~/contexts/LanguageContext";

import { ACHIEVEMENT_ICONS, ACHIEVEMENT_ORDER } from "./achievementIcons";
import type { AchievementId } from "~/lib/achievements";

const known = new Set<string>(ACHIEVEMENT_ORDER);

/** A row of small icons for a player's unlocked achievements. Decorative; the profile has the words. */
export function AchievementStrip({
    ids,
    max = 6,
    className = "",
}: {
    /** Unlocked achievement ids, as the Worker reports them. */
    ids: readonly string[];
    /** How many icons to show before collapsing the rest into "+n". */
    max?: number;
    className?: string;
}) {
    const { t, language } = useI18n();
    // An id from a newer Worker than this build knows is skipped rather than rendered broken.
    const shown = ids.filter((id): id is AchievementId => known.has(id));
    if (shown.length === 0) return null;

    return (
        <span className={`flex flex-wrap items-center gap-1 ${className}`}>
            {shown.slice(0, max).map(id => {
                const Icon = ACHIEVEMENT_ICONS[id];
                return (
                    <span
                        key={id}
                        title={t(`achievement.${id}.name`)}
                        className="border-gm-gold-edge bg-gm-gold text-gm-void flex h-5 w-5 items-center justify-center rounded-[5px] border">
                        <Icon className="h-3 w-3" aria-hidden="true" />
                    </span>
                );
            })}
            {shown.length > max && (
                <span className="text-gm-ink-dim text-xs font-semibold tabular-nums">
                    +{(shown.length - max).toLocaleString(language)}
                </span>
            )}
        </span>
    );
}
