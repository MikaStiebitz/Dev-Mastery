"use client";

import { useI18n } from "~/contexts/LanguageContext";
import { UPCOMING } from "~/lib/games";

/** Empty slots in the cabinet row: ideas for the next games, never links. */
export function NextSlots() {
    const { t } = useI18n();
    return (
        <section aria-labelledby="next-title" className="mx-auto max-w-6xl px-4 pb-24 sm:px-6">
            <div className="grid gap-8 lg:grid-cols-[1fr_2fr] lg:items-center">
                <div>
                    <h2
                        id="next-title"
                        className="font-display text-gm-ink text-[clamp(1.6rem,4vw,2.6rem)] leading-[1.05] text-balance max-sm:[overflow-wrap:anywhere]">
                        {t("next.title")}
                    </h2>
                    <p className="text-gm-ink-soft mt-4 max-w-[30rem] leading-relaxed">{t("next.intro")}</p>
                </div>
                <ul className="grid gap-5 sm:grid-cols-2">
                    {UPCOMING.map(game => (
                        <li key={game.id} className="slot-empty flex flex-col gap-3 p-5">
                            <div className="flex items-center justify-between gap-3">
                                <span className="font-display text-gm-ink-soft text-[1.3rem] leading-tight">
                                    {game.name}
                                </span>
                                <span className="gm-chip border-gm-line text-gm-ink-soft">{t("next.idea")}</span>
                            </div>
                            <p className="font-code text-gm-ink-dim truncate text-xs">
                                <span className="text-gm-cyan">$</span> {game.prompt}
                            </p>
                            <p className="text-gm-ink-soft text-sm leading-relaxed">{t(game.blurb)}</p>
                        </li>
                    ))}
                </ul>
            </div>
        </section>
    );
}
