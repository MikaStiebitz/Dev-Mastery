"use client";

import { isLevelUnlocked } from "@mastery/app";
import { useAppProgress } from "@mastery/app/store";
import { Lock } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";

import { frontendApp } from "~/app.config";
import { useI18n } from "~/contexts/LanguageContext";
import { levelPath } from "~/lib/levels";
import { progressStore, useHydrated } from "~/lib/progress";

/**
 * Levels open one after the other. A locked one still renders (the page is static and the save is read
 * after hydration), but says so and points to the level that opens it; nothing is blocked, so a learner who knows
 * the topic can jump ahead.
 */
export function LevelGate({ levelId, children }: { levelId: string; children: ReactNode }) {
    const { t, pick } = useI18n();
    const progress = useAppProgress(progressStore);
    const hydrated = useHydrated();
    const entry = frontendApp.findLevel(levelId);
    const open = !hydrated || isLevelUnlocked(frontendApp, progress, levelId);
    if (open || !entry) return <>{children}</>;
    const previous = entry.previous;
    return (
        <div className="grid gap-6">
            <div
                className="border-gm-gold-edge bg-gm-night flex flex-wrap items-center gap-3 rounded-[0.8rem] border-2 border-dashed p-4"
                role="status">
                <Lock className="text-gm-gold h-5 w-5 shrink-0" aria-hidden="true" />
                <p className="text-gm-ink-soft min-w-0 flex-[1_1_14rem] text-sm">{t("level.locked")}</p>
                {previous && (
                    <Link href={levelPath(previous.id)} className="btn-arcade btn-arcade-sm btn-arcade-lime">
                        {t("level.goPrevious", { title: pick(previous.title) })}
                    </Link>
                )}
            </div>
            {children}
        </div>
    );
}
