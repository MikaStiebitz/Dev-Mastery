"use client";

import { RequirementChecklist } from "@mastery/ui/RequirementChecklist";
import { Lightbulb, PartyPopper, TriangleAlert } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";

import { RichText } from "~/components/RichText";
import { StarRow } from "~/components/StarRow";
import { WorkbenchView } from "~/components/workbench/Workbench";
import type { ChallengeLevel } from "~/content/types";
import { useI18n } from "~/contexts/LanguageContext";
import { grade, starsFor } from "~/lib/grade";
import { useWorkbench } from "~/lib/useWorkbench";

import { Lesson } from "./Lesson";
import { TaskStatusBar } from "./TaskStatusBar";

/** The key a level's session is kept under while the tab is open. */
export const sessionKey = (levelId: string) => `level:${levelId}`;

/**
 * A task on the simulated server: the lesson, the story, the editor and a checklist that ticks as
 * the requests prove each part. Solving is checked against what was sent and what the server holds
 * now, and then again on a second, hidden dataset (so an answer typed from what is on screen fails).
 */
export function ChallengeView({
    level,
    onSolved,
    next,
}: {
    level: ChallengeLevel;
    onSolved: (mistakes: number) => void;
    /** Where the learner goes after this level. */
    next?: { href: string; label: string } | null;
}) {
    const { t, pick } = useI18n();
    // The session is kept for this tab, so a reload in the middle of a task loses nothing.
    const wb = useWorkbench({ server: level.server, starter: level.starter, persistKey: sessionKey(level.id) });
    const [hints, setHints] = useState(0);
    const reported = useRef(false);

    const result = useMemo(() => grade(level, wb.session), [level, wb.session, wb.version]);
    const stars = starsFor(result.mistakes);

    // The first time everything holds on both datasets, the level counts.
    useEffect(() => {
        if (result.complete && !reported.current) {
            reported.current = true;
            onSolved(result.mistakes);
        }
    }, [result.complete, result.mistakes, onSolved]);

    const labels = level.objectives.map(objective => pick(objective.label));
    const items = labels.map((label, index) => ({ label: <RichText text={label} />, completed: Boolean(result.done[index]) }));

    return (
        <div className="grid gap-5">
            <Lesson paragraphs={level.lesson} />

            <section className="gm-panel grid gap-4 p-5 sm:p-7" aria-label={t("task.title")}>
                <div>
                    <h2 className="text-gm-cyan text-sm font-bold">{t("task.title")}</h2>
                    <p className="text-gm-ink-soft mt-2">{pick(level.story)}</p>
                    <p className="text-gm-ink mt-2 text-lg font-bold [overflow-wrap:anywhere]">
                        <RichText text={pick(level.goal)} />
                    </p>
                </div>

                <RequirementChecklist items={items} />

                {result.solved && result.onlyHere && (
                    <p role="status" className="bg-gm-deep border-gm-gold-edge text-gm-ink flex items-start gap-3 rounded-xl border-2 p-3 text-sm">
                        <TriangleAlert className="text-gm-gold mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                        {t("task.onlyHere")}
                    </p>
                )}

                {result.complete && (
                    <div role="status" className="bg-gm-deep border-gm-lime-edge flex flex-wrap items-center gap-3 rounded-xl border-2 p-3">
                        <PartyPopper className="text-gm-lime h-5 w-5 shrink-0" aria-hidden="true" />
                        <span className="text-gm-lime font-bold">{t("task.solved")}</span>
                        <StarRow stars={stars} label={t("stars.label", { count: stars })} />
                        <span className="text-gm-ink-soft text-sm">
                            {result.mistakes === 0
                                ? t("task.noMistakes")
                                : result.mistakes === 1
                                  ? t("task.mistakesOne")
                                  : t("task.mistakes", { count: result.mistakes })}
                        </span>
                    </div>
                )}

                <div className="border-gm-line grid gap-2 border-t-2 pt-4">
                    {level.hints.slice(0, hints).map((hint, index) => (
                        <p key={index} className="bg-gm-void border-gm-line text-gm-ink flex items-start gap-3 rounded-xl border-2 p-3 text-sm">
                            <Lightbulb className="text-gm-gold mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                            <span>
                                <RichText text={pick(hint)} />
                            </span>
                        </p>
                    ))}
                    {hints < level.hints.length && (
                        <button type="button" onClick={() => setHints(count => count + 1)} className="btn-arcade btn-arcade-night btn-arcade-sm w-fit">
                            <Lightbulb className="h-4 w-4" aria-hidden="true" />
                            {hints === 0 ? t("task.hint") : t("task.hintMore", { shown: hints, total: level.hints.length })}
                        </button>
                    )}
                    <p className="text-gm-ink-dim text-xs">{t("task.starsRule")}</p>
                </div>
            </section>

            <WorkbenchView wb={wb} docIds={level.docs} clock={level.clock} />

            <TaskStatusBar result={result} labels={labels} stars={stars} next={next} onReset={wb.reset} />
        </div>
    );
}
