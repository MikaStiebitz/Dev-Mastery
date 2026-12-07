"use client";

import { useI18n } from "~/contexts/LanguageContext";
import { SEASONAL_COIN_MULTIPLIER } from "~/lib/seasonalEvents";

import { CoinMultiplierMark } from "./CoinMultiplierMark";
import { eventName } from "./seasonMeta";
import { useSeasonalEvent } from "./useSeasonalEvent";

/** The "2×" keycap for a coin readout, while an event runs; nothing otherwise (and before hydration). */
export function SeasonCoinMark({ className = "" }: { className?: string }) {
    const { t } = useI18n();
    const { live, ready } = useSeasonalEvent();
    if (!ready || !live) return null;
    return (
        <CoinMultiplierMark
            multiplier={SEASONAL_COIN_MULTIPLIER}
            label={t("season.marker", { event: eventName(t, live.event.id) })}
            className={className}
        />
    );
}
