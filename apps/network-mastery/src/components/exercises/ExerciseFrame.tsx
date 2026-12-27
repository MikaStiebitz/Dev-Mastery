"use client";

import { Check } from "lucide-react";
import type { ReactNode } from "react";

import { RichText } from "~/components/RichText";
import type { Localized } from "~/content/types";
import { useI18n } from "~/contexts/LanguageContext";

/** The shared shell of an exercise: the situation, the work area, and the explanation once solved. */
export function ExerciseFrame({
    heading,
    lead,
    solved,
    explain,
    children,
}: {
    heading: string;
    lead: Localized;
    solved: boolean;
    explain: Localized;
    children: ReactNode;
}) {
    const { t, pick } = useI18n();
    return (
        <div className="gm-panel p-5 sm:p-7">
            <p
                // The English name in Turkish: SPANNING, not SPANNİNG.
                lang={/^spanning tree$/i.test(heading) ? "en" : undefined}
                className="text-gm-cyan text-xs font-bold tracking-wider uppercase">
                {heading}
            </p>
            <p className="text-gm-ink mt-1 text-lg leading-relaxed">
                <RichText text={pick(lead)} />
            </p>
            <div className="mt-5 grid gap-5">{children}</div>
            {solved && (
                <div role="status" className="bg-gm-deep border-gm-lime-edge mt-6 rounded-[0.9rem] border-2 p-4">
                    <p className="text-gm-lime flex items-center gap-2 font-bold">
                        <Check className="h-4 w-4" strokeWidth={3} aria-hidden="true" />
                        {t("exercise.solved")}
                    </p>
                    <p className="text-gm-ink-dim mt-3 text-xs font-bold tracking-wide uppercase">
                        {t("exercise.explain")}
                    </p>
                    <p className="text-gm-ink mt-1 leading-relaxed">
                        <RichText text={pick(explain)} />
                    </p>
                </div>
            )}
        </div>
    );
}

/** The check button with the verdict of the last check and the number of failed tries. */
export function CheckRow({
    onCheck,
    message,
    mistakes,
    label,
    tone = "cyan",
    disabled,
}: {
    onCheck: () => void;
    message?: string;
    mistakes: number;
    label?: string;
    tone?: "cyan" | "lime";
    disabled?: boolean;
}) {
    const { t } = useI18n();
    return (
        <div className="flex flex-wrap items-center gap-3">
            <button
                type="button"
                onClick={onCheck}
                disabled={disabled}
                className={`btn-arcade btn-arcade-sm ${tone === "lime" ? "btn-arcade-lime" : "btn-arcade-cyan"}`}>
                {label ?? t("exercise.check")}
            </button>
            {message && (
                <p role="status" className="text-gm-ink text-sm font-semibold">
                    {message}
                </p>
            )}
            {mistakes > 0 && <p className="text-gm-ink-dim text-sm">{t("exercise.attempts", { count: mistakes })}</p>}
        </div>
    );
}
