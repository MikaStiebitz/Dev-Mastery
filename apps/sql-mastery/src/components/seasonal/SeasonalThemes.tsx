"use client";

import { separator } from "@mastery/i18n/languages";
import { Check, Coins, Timer } from "lucide-react";
import { useState } from "react";

import { useI18n } from "~/contexts/LanguageContext";
import { useHydrated } from "~/lib/progress";
import {
    formatEventDate,
    formatTimeLeft,
    lastDayOf,
    nextWindow,
    SEASONAL_EVENTS,
    seasonalOffer,
    windowAt,
} from "~/lib/seasonalEvents";
import { LIMITED_ITEMS } from "~/lib/seasonalShop";
import { buyItem, setTheme, useCoins } from "~/lib/shopStore";
import type { ThemeId } from "~/lib/shop";

import { Sheet } from "../sheet/Sheet";
import { eventName, LIMITED_SWATCHES, SEASON_ICONS, themeName } from "./seasonMeta";
import { useSeasonalEvent } from "./useSeasonalEvent";

/**
 * The shop's shelf of limited themes, one per seasonal event: on sale while its event runs, owned for
 * good once bought, otherwise a locked teaser that says when it comes back (a limited item nobody
 * knows exists cannot be looked forward to). The running event's theme comes first.
 */
export function SeasonalThemes() {
    const { t, language } = useI18n();
    const hydrated = useHydrated();
    const { live, now, ready } = useSeasonalEvent();
    const { balance, shop, progress } = useCoins();
    const [announcement, setAnnouncement] = useState("");

    if (!hydrated || !ready) return null;

    const events = [...SEASONAL_EVENTS].sort(
        (a, b) => Number(b.id === live?.event.id) - Number(a.id === live?.event.id),
    );

    return (
        <Sheet
            as="section"
            label={t("season.heading")}
            tab={String(events.length).padStart(2, "0")}
            title={<h2>{t("season.heading")}</h2>}
            className="overflow-hidden shadow-[0_6px_0_var(--color-gm-line)]"
            bodyClassName="">
            <p className="text-gm-ink-soft border-gm-rule border-b px-4 py-3 text-sm">{t("season.note")}</p>
            <ul>
                {events.map(event => {
                    const item = LIMITED_ITEMS.find(candidate => candidate.id === event.themeId)!;
                    const owned = shop.owned.includes(item.id);
                    const offer = seasonalOffer(event, owned, now);
                    const window = windowAt(event, now) ?? nextWindow(event, now);
                    const Icon = SEASON_ICONS[event.id];
                    const [base, main, signature] = LIMITED_SWATCHES[event.themeId];
                    const missing = item.price - balance;
                    const active = shop.theme === item.id;
                    return (
                        <li
                            key={event.id}
                            data-testid={`season-item-${event.themeId}`}
                            className="border-gm-rule grid items-center gap-3 border-b px-4 py-4 last:border-b-0 sm:grid-cols-[minmax(0,1fr)_auto]">
                            <div className="flex min-w-0 items-start gap-3">
                                <span
                                    aria-hidden="true"
                                    className="border-gm-line inline-flex h-9 w-14 shrink-0 overflow-hidden rounded-[6px] border-2"
                                    style={{ background: base }}>
                                    <span className="w-1/3" style={{ background: main }} />
                                    <span className="ms-auto w-1/4" style={{ background: signature }} />
                                </span>
                                <div className="min-w-0">
                                    <h3 className="text-gm-ink flex flex-wrap items-center gap-x-2 font-semibold">
                                        {themeName(t, event.themeId)}
                                        {offer === "on-sale" && (
                                            <span className="border-gm-gold-edge text-gm-gold rounded-full border-2 px-2 py-0.5 text-xs font-bold">
                                                {t("season.limited")}
                                            </span>
                                        )}
                                    </h3>
                                    <p className="text-gm-ink-soft mt-0.5 text-sm leading-relaxed">
                                        {t(`shop.item.${event.themeId}.text`)}
                                    </p>
                                    <p className="text-gm-ink-dim mt-1 flex flex-wrap gap-x-3.5 gap-y-1 text-xs">
                                        <span className="flex items-center gap-1.5">
                                            <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                                            <span>
                                                {eventName(t, event.id)}
                                                {offer === "teaser" && (
                                                    <>
                                                        {separator(language)}
                                                        {t("season.returnsOn", {
                                                            date: formatEventDate(window.start, language),
                                                        })}
                                                    </>
                                                )}
                                            </span>
                                        </span>
                                        {offer === "on-sale" && (
                                            <span className="flex items-center gap-1.5">
                                                <Timer className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                                                <span>
                                                    {t("season.onSaleUntil", {
                                                        date: formatEventDate(lastDayOf(window), language),
                                                    })}
                                                    {separator(language)}
                                                    {t("season.timeLeft", {
                                                        time: formatTimeLeft(window.end - now, language),
                                                    })}
                                                </span>
                                            </span>
                                        )}
                                    </p>
                                </div>
                            </div>
                            <div className="flex items-center gap-3 sm:justify-end">
                                {owned ? (
                                    <button
                                        type="button"
                                        aria-pressed={active}
                                        onClick={() => setTheme(active ? null : (item.id as ThemeId))}
                                        className={`focus-visible:outline-gm-cyan flex min-h-11 cursor-pointer items-center gap-1.5 rounded-full border-2 px-4 text-sm font-bold focus-visible:outline-3 focus-visible:outline-offset-2 ${
                                            active
                                                ? "border-gm-lime-edge bg-gm-lime text-gm-void"
                                                : "border-gm-line text-gm-ink-soft"
                                        }`}>
                                        {active && <Check className="h-4 w-4" aria-hidden="true" />}
                                        {active ? t("season.inUse") : t("season.use")}
                                    </button>
                                ) : offer === "on-sale" ? (
                                    <>
                                        <span className="text-gm-gold flex items-center gap-1.5 font-bold tabular-nums">
                                            <Coins className="h-4 w-4" aria-hidden="true" />
                                            {item.price.toLocaleString(language)}
                                        </span>
                                        <button
                                            type="button"
                                            disabled={missing > 0}
                                            onClick={() => {
                                                const result = buyItem(item.id, progress);
                                                if (result.ok) {
                                                    setAnnouncement(
                                                        t("shop.purchased", {
                                                            item: themeName(t, event.themeId),
                                                            coins: Math.max(0, balance - item.price),
                                                        }),
                                                    );
                                                }
                                            }}
                                            className="btn-arcade btn-arcade-sm btn-arcade-lime disabled:cursor-not-allowed disabled:opacity-50">
                                            {missing > 0
                                                ? t("shop.cantAfford", { missing })
                                                : t("shop.buy", { price: item.price })}
                                        </button>
                                    </>
                                ) : (
                                    <span className="text-gm-ink-dim text-sm">{t("season.closed")}</span>
                                )}
                            </div>
                        </li>
                    );
                })}
            </ul>
            <p className="sr-only" aria-live="polite">
                {announcement}
            </p>
        </Sheet>
    );
}
