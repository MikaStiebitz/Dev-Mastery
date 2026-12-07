"use client";

import { classRules, type StudentClassSummary } from "@mastery/account";
import { CalendarClock, HelpCircle, ListOrdered, Wrench } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";

import { useI18n } from "~/contexts/LanguageContext";
import { findLevel, levelCode, levelPath } from "~/content";
import { useProgress } from "~/lib/progress";

/**
 * A learner's view of their class's rules: the order, the deadlines still ahead, how the hints work
 * and whether the query builder is on. Nothing when the class uses the game's defaults throughout.
 */
export function ClassRulesSummary({ summary }: { summary: StudentClassSummary }) {
    const { t, pick, language } = useI18n();
    const progress = useProgress();
    const rules = classRules(summary);
    const format = (iso: string) =>
        new Intl.DateTimeFormat(language, { dateStyle: "medium", timeStyle: "short" }).format(new Date(iso));

    const dues = summary.levels
        .filter(id => rules.levels[id]?.dueAt && !progress.levels[id] && findLevel(id))
        .map(id => ({ entry: findLevel(id)!, dueAt: rules.levels[id]!.dueAt! }))
        .sort((a, b) => Date.parse(a.dueAt) - Date.parse(b.dueAt))
        .slice(0, 5);

    const items: { icon: ReactNode; text: string }[] = [];
    if (summary.sequential) items.push({ icon: <ListOrdered />, text: t("classRules.summary.order") });
    if (summary.dueAt)
        items.push({ icon: <CalendarClock />, text: t("classRules.summary.due", { when: format(summary.dueAt) }) });
    if (rules.hints !== "on") items.push({ icon: <HelpCircle />, text: t(`classRules.summary.hints.${rules.hints}`) });
    if (!rules.builder) items.push({ icon: <Wrench />, text: t("classRules.summary.builderOff") });
    if (items.length === 0 && dues.length === 0) return null;

    return (
        <section aria-labelledby="class-rules" className="gm-inset space-y-3 p-5">
            <h2 id="class-rules" className="text-gm-ink-dim [font-family:var(--font-code)] text-xs">
                {t("classRules.summary.title")}
            </h2>
            {items.length > 0 && (
                <ul className="space-y-2">
                    {items.map(item => (
                        <li
                            key={item.text}
                            className="text-gm-ink [&>svg]:text-gm-cyan flex items-center gap-2.5 text-sm [&>svg]:h-4 [&>svg]:w-4 [&>svg]:shrink-0">
                            {item.icon}
                            {item.text}
                        </li>
                    ))}
                </ul>
            )}
            {dues.length > 0 && (
                <div>
                    <p className="text-gm-ink-soft text-sm font-semibold">{t("classRules.summary.levelDues")}</p>
                    <ul className="mt-1.5 space-y-1">
                        {dues.map(({ entry, dueAt }) => {
                            const late = Date.parse(dueAt) < Date.now();
                            return (
                                <li key={entry.level.id} className="flex flex-wrap items-baseline gap-x-3 text-sm">
                                    <Link
                                        href={levelPath(entry.level.id)}
                                        className="hover:text-gm-cyan focus-visible:outline-gm-cyan inline-flex min-h-9 items-baseline gap-2 rounded focus-visible:outline-2">
                                        <span className="level-code">{levelCode(entry)}</span>
                                        <span className="text-gm-ink">{pick(entry.level.title)}</span>
                                    </Link>
                                    <span className={late ? "text-gm-coral" : "text-gm-ink-dim"}>{format(dueAt)}</span>
                                </li>
                            );
                        })}
                    </ul>
                </div>
            )}
        </section>
    );
}
