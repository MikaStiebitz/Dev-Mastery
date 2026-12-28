"use client";

import { splitStatements, statementKind, type ExecOutcome } from "@mastery/sql-engine";
import { ArrowRight, Check, ClipboardList, Table2 } from "lucide-react";
import { useCallback, useEffect, useMemo, useRef } from "react";

import { useI18n } from "~/contexts/LanguageContext";
import { visibleSeed, type Course } from "~/content";
import type { ExamTask } from "~/content/exams";
import { getEngine } from "~/lib/engine";
import { examDraftKey } from "~/lib/exam/rules";
import { examVerdict, gradeExamTask } from "~/lib/exam/grade";
import { countsForGrading, type Feedback } from "~/lib/feedback";

import { RichText } from "../RichText";
import { SqlEditor } from "../console/SqlEditor";
import { useSqlConsole } from "../console/useSqlConsole";
import { Sheet } from "../sheet/Sheet";
import { TablesPanel } from "../TablesPanel";

interface ExamTaskPanelProps {
    course: Course;
    task: ExamTask;
    index: number;
    total: number;
    solved: boolean;
    /** The scripts that ran in this task before (a reload, or a switch back to it). */
    journal: readonly string[];
    /** Called with the task's whole history after every script that counts for grading. */
    onJournal: (taskId: string, scripts: string[]) => void;
    onSolved: (taskId: string) => void;
    /** The next unsolved task, or the result when every task is solved. */
    onNext: () => void;
    nextLabel: string;
    /** No task is left open: the way on is the result, not another task. */
    allSolved: boolean;
}

/**
 * One exam task: what to do, the editor on its own database, and the table view. No lesson, no
 * hints, no toolbox and no query builder. Every script is kept in the attempt's journal, so a
 * reload or a switch to another task and back finds the data where the learner left it.
 */
export function ExamTaskPanel({
    course,
    task,
    index,
    total,
    solved,
    journal,
    onJournal,
    onSolved,
    onNext,
    nextLabel,
    allSolved,
}: ExamTaskPanelProps) {
    const { t, pick } = useI18n();
    const seed = useMemo(() => visibleSeed(course), [course]);
    const scripts = useRef<string[]>([...journal]);
    const restartsSeen = useRef(0);
    const solvedRef = useRef(solved);
    solvedRef.current = solved;

    useEffect(() => {
        restartsSeen.current = getEngine().restarts;
    }, []);

    const onScript = useCallback(
        async (script: string, outcome: ExecOutcome): Promise<Feedback | undefined> => {
            const engine = getEngine();
            const workerRestarted = engine.restarts > restartsSeen.current;
            restartsSeen.current = engine.restarts;
            if (countsForGrading(script, outcome, workerRestarted)) {
                scripts.current = [...scripts.current, script];
                onJournal(task.id, scripts.current);
            }
            if (!outcome.ok && outcome.timedOut) return undefined;
            const changes = splitStatements(script).some(statement => statementKind(statement) !== "query");
            if (task.task.kind === "query" && !(outcome.ok && outcome.results.length > 0)) return undefined;
            if (task.task.kind === "state" && !changes) return undefined;
            try {
                const verdict = examVerdict(await gradeExamTask(engine.factory, course, task, scripts.current));
                if (verdict === "solved") {
                    if (!solvedRef.current) onSolved(task.id);
                    // The solved banner under the result says it, with the way on.
                    return undefined;
                }
                // A query that failed already shows SQLite's message; saying "not right" adds nothing.
                if (!outcome.ok) return undefined;
                const detail = {
                    notYet: undefined,
                    hiddenOnly: "feedback.hiddenOnly",
                    open: "feedback.openTransaction",
                    notAtomic: "feedback.notAtomic",
                } as const;
                const key = detail[verdict];
                return { tone: "hint", title: t("exam.feedback.notYet"), ...(key ? { detail: t(key) } : {}) };
            } catch {
                return undefined;
            } finally {
                restartsSeen.current = engine.restarts;
            }
        },
        [course, onJournal, onSolved, task, t],
    );

    const onReset = useCallback(() => {
        scripts.current = [];
        onJournal(task.id, []);
    }, [onJournal, task.id]);

    const sql = useSqlConsole({ seed, draftKey: examDraftKey(task.id), onScript, onReset, replay: journal });

    const banner = solved ? (
        <div className="border-gm-lime-edge bg-gm-lime text-gm-void mt-3 flex items-stretch overflow-hidden rounded-[8px] border-2 font-sans shadow-[0_4px_0_var(--color-gm-lime-edge)]">
            <span
                className="border-gm-lime-edge flex w-11 shrink-0 items-center justify-center border-e-2"
                aria-hidden="true">
                <Check className="h-5 w-5" strokeWidth={3} />
            </span>
            <div className="flex min-w-0 flex-1 flex-wrap items-center justify-between gap-3 px-3 py-2.5">
                <p className="text-sm font-bold">{t(allSolved ? "exam.task.solvedAll" : "exam.task.solved")}</p>
                <button
                    type="button"
                    onClick={onNext}
                    className="bg-gm-void text-gm-lime focus-visible:outline-gm-void flex min-h-11 cursor-pointer items-center gap-1.5 rounded-[6px] px-3 text-sm font-semibold focus-visible:outline-3 focus-visible:outline-offset-2">
                    {nextLabel}
                    <ArrowRight className="h-4 w-4 rtl:rotate-180" aria-hidden="true" />
                </button>
            </div>
        </div>
    ) : null;

    return (
        <div className="grid grid-cols-1 gap-3 sm:gap-4 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,0.9fr)]">
            <div className="flex min-w-0 flex-col gap-3 sm:gap-4">
                <Sheet
                    as="section"
                    label={pick(task.title)}
                    tab={
                        <>
                            <ClipboardList className="h-3.5 w-3.5" aria-hidden="true" />
                            {t("exam.task.label", { n: index + 1, total })}
                        </>
                    }
                    meta={solved ? [t("exam.hud.solved")] : []}
                    className="overflow-hidden"
                    bodyClassName="px-4 py-4 sm:px-5">
                    <h2 className="font-display text-gm-ink text-xl leading-tight sm:text-2xl">{pick(task.title)}</h2>
                    <p className="text-gm-ink mt-2 max-w-[62ch] text-base leading-relaxed [text-wrap:pretty]">
                        <RichText text={pick(task.goal)} />
                    </p>
                </Sheet>
                <SqlEditor
                    console={sql}
                    path={`~/exam/${course.id}/${index + 1}.db`}
                    footer={banner}
                    onReset={() => void sql.reset()}
                    resetLabel={t("exam.task.reset")}
                    className="min-h-[460px] lg:h-[560px]"
                    autoFocus
                />
            </div>
            <Sheet
                tab={
                    <>
                        <Table2 className="h-3.5 w-3.5" aria-hidden="true" />
                        {t("tables.label")}
                    </>
                }
                meta={[`${course.dataset.id}.db`]}
                className="flex min-w-0 flex-col overflow-hidden lg:sticky lg:top-[calc(var(--gm-header-h)+5rem)] lg:h-[720px]"
                bodyClassName="flex min-h-[360px] flex-1 flex-col p-3 sm:p-4">
                <TablesPanel
                    dbId={sql.dbId}
                    seed={seed}
                    schema={sql.schema}
                    dataVersion={sql.dataVersion}
                    initialTable={task.focusTable}
                />
            </Sheet>
        </div>
    );
}
