"use client";

import { RequirementChecklist } from "@mastery/ui/RequirementChecklist";
import { useEffect, useMemo } from "react";

import { RichText } from "~/components/RichText";
import { TaskStatusBar } from "~/components/level/TaskStatusBar";
import { WorkbenchView } from "~/components/workbench/Workbench";
import type { ExamTask } from "~/content/types";
import { useI18n } from "~/contexts/LanguageContext";
import { grade } from "~/lib/grade";
import { useWorkbench } from "~/lib/useWorkbench";

/**
 * One exam task: the same workbench as a level, without lesson and hints. It reports whether the
 * task holds on both datasets; the page adds up the points.
 */
export function ExamTaskView({ task, onResult }: { task: ExamTask; onResult: (id: string, complete: boolean) => void }) {
    const { t, pick } = useI18n();
    const wb = useWorkbench({ server: task.server, starter: task.starter });
    const result = useMemo(() => grade(task, wb.session), [task, wb.session, wb.version]);

    useEffect(() => {
        onResult(task.id, result.complete);
    }, [task.id, result.complete, onResult]);

    const labels = task.objectives.map(objective => pick(objective.label));
    const items = labels.map((label, index) => ({ label: <RichText text={label} />, completed: Boolean(result.done[index]) }));

    return (
        <div className="grid gap-4">
            <section className="gm-panel grid gap-3 p-5" aria-label={t("task.title")}>
                <p className="text-gm-gold text-sm font-bold">{t("exam.points", { count: task.points })}</p>
                <p className="text-gm-ink-soft">{pick(task.story)}</p>
                <p className="text-gm-ink text-lg font-bold [overflow-wrap:anywhere]">
                    <RichText text={pick(task.goal)} />
                </p>
                <RequirementChecklist items={items} />
                {result.solved && result.onlyHere && <p className="text-gm-gold text-sm">{t("task.onlyHere")}</p>}
            </section>
            <WorkbenchView wb={wb} docIds={task.docs} clock={task.clock} />
            <TaskStatusBar result={result} labels={labels} onReset={wb.reset} />
        </div>
    );
}
