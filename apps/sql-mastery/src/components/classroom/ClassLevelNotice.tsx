"use client";

import { ArrowRight, CalendarClock, ListOrdered } from "lucide-react";
import Link from "next/link";

import { useI18n } from "~/contexts/LanguageContext";
import { findLevel, levelCode, levelPath } from "~/content";
import { useClassCacheRefresh } from "~/lib/classPolicy";
import { useProgress } from "~/lib/progress";

import { useLevelPolicy } from "./useLevelPolicy";

/**
 * Above a class level: its deadline, and in a class played in order the level to finish first. Not
 * hideable like the class bar, because both are the teacher's instructions for this level. Renders
 * nothing outside a class, on a level the class does not follow, or with nothing to say.
 */
export function ClassLevelNotice({ levelId, className = "" }: { levelId: string; className?: string }) {
    const { t, pick, language } = useI18n();
    const policy = useLevelPolicy(levelId);
    const progress = useProgress();
    // The teacher may have changed the class's levels or rules since the cache was written, or this
    // browser never listed the learner's classes: a level asks for the list now and then (see
    // `refreshClassCache`). A learner known to be in no class, or signed out, never does.
    useClassCacheRefresh(true);
    if (!policy) return null;

    const done = Boolean(progress.levels[levelId]);
    const due = policy.dueAt && !done ? new Date(policy.dueAt) : null;
    const overdue = due !== null && due.getTime() < Date.now();
    const blocked = policy.blockedBy ? findLevel(policy.blockedBy) : undefined;
    if (!due && !blocked) return null;

    const when = due ? new Intl.DateTimeFormat(language, { dateStyle: "medium", timeStyle: "short" }).format(due) : "";

    return (
        <div className={`flex flex-col gap-2 ${className}`}>
            {due && (
                <p
                    className={`flex min-h-11 items-center gap-2 rounded-[10px] border-2 px-3 py-2 text-sm ${
                        overdue ? "border-gm-coral/60 text-gm-coral" : "border-gm-line text-gm-ink-soft"
                    }`}>
                    <CalendarClock className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>
                        {overdue
                            ? t("classRules.due.overdue", { when, teacher: policy.teacher })
                            : t("classRules.due.until", { when, teacher: policy.teacher })}
                    </span>
                </p>
            )}
            {blocked && (
                <div className="border-gm-gold/50 bg-gm-gold/5 flex flex-wrap items-center gap-x-3 gap-y-2 rounded-[10px] border-2 px-3 py-2 text-sm">
                    <ListOrdered className="text-gm-gold h-4 w-4 shrink-0" aria-hidden="true" />
                    <span className="text-gm-ink-soft min-w-0 flex-1">
                        {t("classRules.order.text", { name: policy.className })}
                    </span>
                    <Link
                        href={levelPath(blocked.level.id)}
                        className="text-gm-gold hover:bg-gm-deep focus-visible:outline-gm-cyan inline-flex min-h-11 items-center gap-1.5 rounded-[0.6rem] px-2 font-semibold focus-visible:outline-3 focus-visible:outline-offset-2">
                        {t("classRules.order.first", {
                            code: levelCode(blocked),
                            title: pick(blocked.level.title),
                        })}
                        <ArrowRight className="h-4 w-4 rtl:rotate-180" aria-hidden="true" />
                    </Link>
                </div>
            )}
        </div>
    );
}
