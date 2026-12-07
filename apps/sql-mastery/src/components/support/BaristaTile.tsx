"use client";

import { Check } from "lucide-react";

import { useI18n } from "~/contexts/LanguageContext";
import { setBarista, supporterCodesConfigured, useBarista, useSupporter } from "~/lib/support/store";

/**
 * The Barista look as a row in the shop's "Looks" sheet. Not for sale: it appears only for a
 * supporter (and in a build that can check codes at all), and it is switched on and off here.
 */
export function BaristaTile() {
    const { t } = useI18n();
    const supporter = useSupporter();
    const on = useBarista();
    if (!supporter || !supporterCodesConfigured()) return null;

    return (
        <li
            data-testid="shop-item-barista"
            className="border-gm-rule grid items-center gap-3 border-b px-4 py-4 last:border-b-0 sm:grid-cols-[minmax(0,1fr)_auto]">
            <div className="flex min-w-0 items-start gap-3">
                <span
                    aria-hidden="true"
                    className="border-gm-line inline-flex h-9 w-14 shrink-0 overflow-hidden rounded-[6px] border-2"
                    style={{ background: "oklch(0.17 0.03 55)" }}>
                    <span className="w-1/3" style={{ background: "oklch(0.5 0.1 50)" }} />
                    <span className="ms-auto w-1/4" style={{ background: "oklch(0.86 0.1 75)" }} />
                </span>
                <div className="min-w-0">
                    <h3 className="text-gm-ink font-semibold">{t("support.barista.name")}</h3>
                    <p className="text-gm-ink-soft mt-0.5 text-sm leading-relaxed">{t("support.barista.text")}</p>
                </div>
            </div>
            <button
                type="button"
                role="switch"
                aria-checked={on}
                aria-label={t("support.barista.name")}
                onClick={() => setBarista(!on)}
                className={`focus-visible:outline-gm-cyan inline-flex min-h-11 min-w-20 cursor-pointer items-center justify-center gap-1.5 rounded-full border-2 px-4 text-sm font-bold focus-visible:outline-3 focus-visible:outline-offset-2 ${
                    on ? "border-gm-lime-edge bg-gm-lime text-gm-void" : "border-gm-line text-gm-ink-soft"
                }`}>
                {on && <Check className="h-4 w-4" aria-hidden="true" />}
                {on ? t("support.barista.on") : t("support.barista.off")}
            </button>
        </li>
    );
}
