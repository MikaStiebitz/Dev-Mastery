"use client";

import type { TeacherClassDetail } from "@mastery/account";
import { AlertTriangle, HelpCircle, Hourglass } from "lucide-react";
import Link from "next/link";
import { useMemo } from "react";

import { useI18n } from "~/contexts/LanguageContext";
import { findLevel, levelCode, levelPath } from "~/content";
import { relativeTime } from "~/lib/classroom";
import { formatDuration, openAttempts, STUCK_MINUTES, STUCK_TRIES } from "~/lib/classStats";

/**
 * Who is working on what right now, the ones who seem stuck first: a level they have not solved,
 * with how many tries it took so far and since when. "Stuck" is a rule of thumb (`STUCK_TRIES`
 * failed tries or `STUCK_MINUTES` minutes), said in the lead, so the teacher can weigh it.
 */
export function NeedsHelp({ detail, loadedAt }: { detail: TeacherClassDetail; loadedAt: number }) {
    const { t, pick, language } = useI18n();
    const attempts = useMemo(() => openAttempts(detail, loadedAt).filter(item => item.active), [detail, loadedAt]);
    const stuck = attempts.filter(item => item.stuck).length;

    return (
        <section aria-labelledby="needs-help-title" className="sheet min-w-0 shadow-[0_6px_0_var(--color-gm-line)]">
            <div className="sheet-head">
                <span className="sheet-tab">{t("classTeach.live.tab")}</span>
                <h2 id="needs-help-title" className="sheet-title">
                    {t("classTeach.live.title")}
                </h2>
                <span className={`sheet-meta ${stuck > 0 ? "text-gm-coral" : ""}`}>
                    {t("classTeach.live.stuckCount", { count: stuck })}
                </span>
            </div>
            <p className="text-gm-ink-dim border-gm-rule border-b px-4 py-2.5 text-xs leading-relaxed">
                {t("classTeach.live.lead", { tries: STUCK_TRIES, minutes: STUCK_MINUTES })}
            </p>
            {attempts.length === 0 ? (
                <p className="text-gm-ink-soft p-4 text-sm">{t("classTeach.live.empty")}</p>
            ) : (
                <ul>
                    {attempts.map(item => {
                        const entry = findLevel(item.levelId);
                        return (
                            <li
                                key={`${item.username}:${item.levelId}`}
                                className={`border-gm-rule flex flex-wrap items-center gap-x-4 gap-y-1 border-b px-4 py-2.5 last:border-b-0 ${
                                    item.stuck ? "mark-coral" : ""
                                }`}>
                                <span className="text-gm-ink min-w-[8rem] font-semibold">{item.username}</span>
                                {entry && (
                                    <Link
                                        href={levelPath(item.levelId)}
                                        className="hover:text-gm-cyan focus-visible:outline-gm-cyan flex min-w-0 flex-1 items-baseline gap-2 rounded text-sm focus-visible:outline-2">
                                        <span className="level-code shrink-0">{levelCode(entry)}</span>
                                        <span className="text-gm-ink-soft truncate">{pick(entry.level.title)}</span>
                                    </Link>
                                )}
                                <span className="flex flex-wrap items-center gap-x-3 gap-y-1 [font-family:var(--font-code)] text-xs whitespace-nowrap tabular-nums">
                                    <span
                                        className={`inline-flex items-center gap-1 ${item.tries >= STUCK_TRIES ? "text-gm-coral" : "text-gm-ink-soft"}`}
                                        title={t("classTeach.live.triesTitle", {
                                            mistakes: item.mistakes,
                                            wrong: item.wrong,
                                        })}>
                                        <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />
                                        {item.tries === 1
                                            ? t("classTeach.live.triesOne")
                                            : t("classTeach.live.tries", { count: item.tries })}
                                    </span>
                                    <span className="text-gm-ink-soft inline-flex items-center gap-1">
                                        <Hourglass className="h-3.5 w-3.5" aria-hidden="true" />
                                        {formatDuration(item.elapsed / 1000, language)}
                                    </span>
                                    {item.hinted && (
                                        <span className="text-gm-cyan inline-flex items-center gap-1">
                                            <HelpCircle className="h-3.5 w-3.5" aria-hidden="true" />
                                            {t("classTeach.live.hinted")}
                                        </span>
                                    )}
                                    <time dateTime={item.updatedAt} className="text-gm-ink-dim">
                                        {relativeTime(item.updatedAt, loadedAt, language)}
                                    </time>
                                </span>
                                {item.stuck && <span className="sr-only">{t("classTeach.live.stuck")}</span>}
                            </li>
                        );
                    })}
                </ul>
            )}
        </section>
    );
}
