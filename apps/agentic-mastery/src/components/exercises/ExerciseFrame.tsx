"use client";

import { Check } from "lucide-react";
import { useEffect, useRef, type ReactNode } from "react";

import { RichText } from "~/components/RichText";
import type { Localized } from "~/content/types";
import { useI18n } from "~/contexts/LanguageContext";
import { reveal } from "~/lib/focus";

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
    const result = useRef<HTMLDivElement>(null);
    const wasSolved = useRef(solved);

    // Solving removes or disables the control the learner just used. Hand focus to the result, so the
    // keyboard stays in the exercise and the explanation is on screen.
    useEffect(() => {
        if (solved && !wasSolved.current) reveal(result.current);
        wasSolved.current = solved;
    }, [solved]);

    return (
        <div className="gm-panel p-5 sm:p-7">
            <p className="text-gm-cyan text-xs font-bold tracking-wider uppercase">{heading}</p>
            <p className="text-gm-ink mt-1 text-lg leading-relaxed">
                <RichText text={pick(lead)} />
            </p>
            <div className="mt-5 grid gap-5">{children}</div>
            {solved && (
                <div
                    ref={result}
                    tabIndex={-1}
                    role="status"
                    className="bg-gm-deep border-gm-lime-edge focus-visible:outline-gm-cyan mt-6 scroll-mt-24 rounded-[0.9rem] border-2 p-4 focus-visible:outline-3 focus-visible:outline-offset-2">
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
