"use client";

import { AppIcon } from "@mastery/app/AppIcon";
import { localize } from "@mastery/app/registry";

import { useI18n } from "~/contexts/LanguageContext";
import { UPCOMING } from "~/lib/games";

/**
 * Empty slots in the cabinet row: the announced games, never links. While nothing is announced the
 * whole section stays away, so the page never promises "the next apps" above an empty list.
 */
export function NextSlots() {
    const { t, language } = useI18n();
    if (UPCOMING.length === 0) return null;
    return (
        <section aria-labelledby="next-title" className="mx-auto max-w-6xl px-4 pb-24 sm:px-6">
            <div className="grid gap-8">
                <div>
                    <h2
                        id="next-title"
                        className="font-display text-gm-ink text-[clamp(1.6rem,4vw,2.6rem)] leading-[1.05] text-balance max-sm:[overflow-wrap:anywhere]">
                        {t("next.title")}
                    </h2>
                    <p className="text-gm-ink-soft mt-4 max-w-[30rem] leading-relaxed">{t("next.intro")}</p>
                </div>
                <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                    {UPCOMING.map(game => (
                        <li key={game.id} className="slot-empty flex flex-col gap-3 p-5">
                            <div className="flex items-center justify-between gap-3">
                                <span className="font-display text-gm-ink-soft flex items-center gap-2.5 text-[1.3rem] leading-tight">
                                    <AppIcon name={game.icon} className="text-gm-ink-dim h-5 w-5 shrink-0" />
                                    {game.name}
                                </span>
                                <span className="gm-chip border-gm-line text-gm-ink-soft shrink-0">
                                    {t("next.idea")}
                                </span>
                            </div>
                            <p className="font-code text-gm-ink-dim truncate text-xs">
                                <span className="text-gm-cyan">$</span> {game.prompt}
                            </p>
                            <p className="text-gm-ink-soft text-sm leading-relaxed">
                                {localize(game.tagline, language)}
                            </p>
                        </li>
                    ))}
                </ul>
            </div>
        </section>
    );
}
