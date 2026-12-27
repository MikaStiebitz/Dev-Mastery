"use client";

import { Timer } from "lucide-react";

import { useI18n } from "~/contexts/LanguageContext";
import { formatClock } from "~/lib/clock";

const STEPS = [1, 5, 30, 60, 300] as const;

/** The simulated clock: waiting is part of using an API (tokens expire, limits reset, jobs finish). */
export function ClockControl({ elapsed, onWait }: { elapsed: number; onWait: (seconds: number) => void }) {
    const { t, language } = useI18n();
    return (
        <section className="gm-panel p-4" aria-label={t("clock.title")}>
            <div className="flex items-center justify-between gap-3">
                <h2 className="text-gm-ink-dim flex items-center gap-2 text-xs font-bold tracking-wide uppercase">
                    <Timer className="h-4 w-4" aria-hidden="true" />
                    {t("clock.title")}
                </h2>
                <p dir="ltr" className="font-display text-gm-gold text-xl tabular-nums" role="timer" aria-live="off">
                    +{formatClock(elapsed, language)}
                </p>
            </div>
            <p className="text-gm-ink-soft mt-2 text-sm">{t("clock.hint")}</p>
            <div className="mt-3 flex flex-wrap gap-2">
                {STEPS.map(seconds => (
                    <button key={seconds} type="button" onClick={() => onWait(seconds)} className="btn-arcade btn-arcade-night btn-arcade-sm">
                        {seconds >= 60 ? t("clock.minutes", { count: seconds / 60 }) : t("clock.seconds", { count: seconds })}
                    </button>
                ))}
            </div>
        </section>
    );
}
