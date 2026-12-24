"use client";

import { ArrowRight, ShoppingCart, Timer } from "lucide-react";
import Link from "next/link";

import { useI18n } from "~/contexts/LanguageContext";
import {
    formatEventDate,
    formatMultiplier,
    formatTimeLeft,
    lastDayOf,
    SEASONAL_COIN_MULTIPLIER,
    windowProgress,
} from "~/lib/seasonalEvents";

import { Sheet } from "../sheet/Sheet";
import { eventName, eventPitch, SEASON_ICONS, themeName } from "./seasonMeta";
import { useSeasonalEvent } from "./useSeasonalEvent";

/**
 * The home page's announcement of a running event, drawn as a data sheet like the rest of the app:
 * the event's name on the table-name tab, the time left as a meta cell, the pitch, what doubles, and
 * a rail of the event's days with today marked. The way to the limited theme is one link to the shop.
 *
 * Renders nothing until the clock has been read after hydration (see useSeasonalEvent). The page
 * mounts it below the player's stats, so it appears without moving anything the learner is looking at.
 */
export function SeasonBanner() {
    const { live, now, ready } = useSeasonalEvent();
    const { t, language } = useI18n();

    if (!ready || !live) return null;

    const { event, window } = live;
    const Icon = SEASON_ICONS[event.id];
    const name = eventName(t, event.id);
    const start = formatEventDate(window.start, language);
    const end = formatEventDate(lastDayOf(window), language);
    const left = formatTimeLeft(window.end - now, language);
    const progress = windowProgress(window, now);

    return (
        <section aria-labelledby="season-banner-title" className="container mx-auto px-4 pb-24">
            <Sheet
                tab={
                    <>
                        <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                        <span className="hidden sm:inline">{event.id.replaceAll("-", "_")}</span>
                    </>
                }
                title={
                    <h2 id="season-banner-title" className="truncate">
                        {name}
                    </h2>
                }
                className="overflow-hidden shadow-[0_6px_0_var(--color-gm-line)]"
                bodyClassName="grid gap-6 p-5 sm:p-6 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,0.8fr)] lg:items-center">
                <div className="min-w-0">
                    {/* Not a header cell: on a phone the header has no room for it next to the name. */}
                    <p className="text-gm-ink-dim mb-3 flex items-center gap-1.5 text-xs">
                        <Timer className="h-3.5 w-3.5" aria-hidden="true" />
                        <span className="[font-family:var(--font-code)]">{t("season.timeLeft", { time: left })}</span>
                    </p>
                    <p className="text-gm-ink max-w-[36rem] text-lg leading-relaxed text-pretty">
                        {eventPitch(t, live, language)}
                    </p>
                    <div className="mt-5 flex max-w-[36rem] items-start gap-4">
                        {/* The one loud thing in the band, and it is gold because it is coins. */}
                        <span
                            className="bg-gm-gold text-gm-void flex h-12 min-w-14 shrink-0 items-center justify-center rounded-[8px] px-2 text-2xl font-extrabold tabular-nums shadow-[0_4px_0_var(--color-gm-gold-edge)]"
                            aria-hidden="true">
                            {formatMultiplier(SEASONAL_COIN_MULTIPLIER, language)}
                        </span>
                        <div className="min-w-0">
                            <p className="text-gm-ink font-semibold">{t("season.doubleCoins")}</p>
                            <p className="text-gm-ink-soft mt-1 text-sm leading-relaxed text-pretty">
                                {t("season.doubleCoinsDetail")}
                            </p>
                        </div>
                    </div>
                </div>

                <div className="flex min-w-0 flex-col gap-5">
                    <Link
                        href="/shop/"
                        className="btn-arcade btn-arcade-grape h-auto max-w-full py-3 leading-tight max-sm:w-full max-sm:[font-family:var(--font-sans)] max-sm:text-[0.9375rem] max-sm:font-semibold max-sm:tracking-normal">
                        <ShoppingCart className="text-gm-gold h-5 w-5 shrink-0" aria-hidden="true" />
                        <span className="min-w-0 text-start [text-wrap:balance]">
                            {t("season.shopCta", { theme: themeName(t, event.themeId) })}
                        </span>
                        <ArrowRight className="h-5 w-5 shrink-0 rtl:rotate-180" aria-hidden="true" />
                    </Link>

                    {/* The event's days as one bar; today is the end of the filled part. */}
                    <div
                        role="img"
                        aria-label={t("season.rail", { event: name, start, end, time: left })}
                        className="min-w-0">
                        <div className="bg-gm-void border-gm-line h-2.5 overflow-hidden rounded-full border">
                            <div className="bg-gm-cyan h-full" style={{ width: `${(progress * 100).toFixed(1)}%` }} />
                        </div>
                        <div className="text-gm-ink-dim mt-1.5 flex justify-between gap-4 text-xs" aria-hidden="true">
                            <span>{start}</span>
                            <span>{end}</span>
                        </div>
                    </div>
                </div>
            </Sheet>
        </section>
    );
}
