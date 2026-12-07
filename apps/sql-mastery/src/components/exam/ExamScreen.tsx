"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import type { Course } from "~/content";
import type { ExamPaper, ExamTask } from "~/content/exams";
import { getCertificate } from "~/lib/certificate";
import { recordExamOutcome, readExamResults, useExamResults } from "~/lib/exam/results";
import {
    attemptStorageKey,
    clearAttempt,
    createAttempt,
    drawExamTasks,
    gradeExam,
    isExpired,
    loadAttempt,
    loadJournals,
    saveAttempt,
    type ExamAttempt,
    type ExamEndReason,
    type ExamJournals,
    type ExamOutcome,
} from "~/lib/exam/rules";
import { useProgress } from "~/lib/progress";

import { ExamBriefing } from "./ExamBriefing";
import { ExamResults } from "./ExamResults";
import { ExamRunner } from "./ExamRunner";

type Phase =
    | { name: "loading" }
    | { name: "briefing" }
    | { name: "running"; attempt: ExamAttempt; journals: ExamJournals }
    | { name: "results"; outcome: ExamOutcome };

/**
 * The exam page from start to finish: briefing, the exam, the result. A running attempt is picked
 * up straight away, so a reload lands back in the exam; one whose time ran out while nobody was
 * looking is graded on the spot, as if the page had stayed open. When another tab takes the
 * attempt over (hands it in, or starts a new one), this tab steps back instead of writing over it.
 */
export function ExamScreen({ course, exam }: { course: Course; exam: ExamPaper }) {
    const progress = useProgress();
    const results = useExamResults();
    const [phase, setPhase] = useState<Phase>({ name: "loading" });
    const attemptRef = useRef<ExamAttempt | null>(null);
    const finishedRef = useRef(false);
    /** The running attempt made it into storage, where another tab could take it over. */
    const storedRef = useRef(false);

    const taskIds = useMemo(() => new Set(exam.pool.map(task => task.id)), [exam]);
    const tasksOf = useCallback(
        (ids: readonly string[]) =>
            ids.map(id => exam.pool.find(task => task.id === id)).filter((task): task is ExamTask => Boolean(task)),
        [exam],
    );

    const certificate = getCertificate(course, progress, results);
    const record = results[course.id];

    const isCurrent = useCallback(
        (attempt: ExamAttempt) =>
            !storedRef.current || loadAttempt(course.id, taskIds)?.startedAt === attempt.startedAt,
        [course.id, taskIds],
    );

    const abandon = useCallback(() => {
        attemptRef.current = null;
        finishedRef.current = true;
        setPhase({ name: "briefing" });
    }, []);

    useEffect(() => {
        const onStorage = (event: StorageEvent) => {
            if (event.key !== null && event.key !== attemptStorageKey(course.id)) return;
            const attempt = attemptRef.current;
            if (attempt && !finishedRef.current && !isCurrent(attempt)) abandon();
        };
        window.addEventListener("storage", onStorage);
        return () => window.removeEventListener("storage", onStorage);
    }, [abandon, course.id, isCurrent]);

    const finishAttempt = useCallback(
        (attempt: ExamAttempt, reason: ExamEndReason): ExamOutcome => {
            const outcome = gradeExam(attempt, exam.passMark, Date.now(), reason);
            recordExamOutcome(outcome);
            clearAttempt(course.id, attempt.taskIds);
            attemptRef.current = null;
            return outcome;
        },
        [course.id, exam.passMark],
    );

    // Pick up where the learner left off, once per mount.
    const resumed = useRef(false);
    useEffect(() => {
        if (resumed.current) return;
        resumed.current = true;
        const saved = loadAttempt(course.id, taskIds);
        if (!saved) {
            setPhase({ name: "briefing" });
            return;
        }
        if (isExpired(saved, Date.now())) {
            finishedRef.current = true;
            setPhase({ name: "results", outcome: finishAttempt(saved, "timeout") });
            return;
        }
        attemptRef.current = saved;
        finishedRef.current = false;
        storedRef.current = true;
        setPhase({ name: "running", attempt: saved, journals: loadJournals(course.id, saved.taskIds) });
    }, [course.id, finishAttempt, taskIds]);

    const ready = certificate.levelsComplete;
    const start = useCallback(() => {
        if (!ready) return;
        const drawn = drawExamTasks(exam.pool, readExamResults()[course.id]?.lastTaskIds ?? []);
        const attempt = createAttempt(exam, drawn, Date.now());
        clearAttempt(
            course.id,
            exam.pool.map(task => task.id),
        );
        storedRef.current = saveAttempt(attempt);
        attemptRef.current = attempt;
        finishedRef.current = false;
        setPhase({ name: "running", attempt, journals: {} });
        window.scrollTo({ top: 0 });
    }, [course.id, exam, ready]);

    const updateAttempt = useCallback(
        (change: (attempt: ExamAttempt) => ExamAttempt) => {
            const current = attemptRef.current;
            if (!current || finishedRef.current) return;
            const next = change(current);
            if (next === current) return;
            if (!isCurrent(current)) return abandon();
            attemptRef.current = next;
            saveAttempt(next);
            setPhase(phase => (phase.name === "running" ? { ...phase, attempt: next } : phase));
        },
        [abandon, isCurrent],
    );

    const stillCurrent = useCallback(() => {
        const attempt = attemptRef.current;
        if (attempt && !finishedRef.current && isCurrent(attempt)) return true;
        if (!finishedRef.current) abandon();
        return false;
    }, [abandon, isCurrent]);

    const finish = useCallback(
        (reason: ExamEndReason) => {
            const attempt = attemptRef.current;
            if (!attempt || finishedRef.current) return;
            if (!isCurrent(attempt)) return abandon();
            finishedRef.current = true;
            setPhase({ name: "results", outcome: finishAttempt(attempt, reason) });
            window.scrollTo({ top: 0 });
        },
        [abandon, finishAttempt, isCurrent],
    );

    const runningIds = phase.name === "running" ? phase.attempt.taskIds.join("|") : "";
    const runningTasks = useMemo(() => (runningIds ? tasksOf(runningIds.split("|")) : []), [runningIds, tasksOf]);

    if (phase.name === "loading") return <div className="min-h-[60vh]" aria-busy="true" />;

    if (phase.name === "running") {
        return (
            <ExamRunner
                course={course}
                exam={exam}
                attempt={phase.attempt}
                tasks={runningTasks}
                initialJournals={phase.journals}
                updateAttempt={updateAttempt}
                isCurrent={stillCurrent}
                onFinish={finish}
            />
        );
    }

    return (
        <div className="container mx-auto max-w-5xl px-3 py-6 sm:px-4 sm:py-10">
            {phase.name === "results" ? (
                <ExamResults
                    course={course}
                    exam={exam}
                    outcome={phase.outcome}
                    certificate={certificate}
                    onRetry={ready ? start : () => setPhase({ name: "briefing" })}
                />
            ) : (
                <ExamBriefing course={course} exam={exam} certificate={certificate} record={record} onStart={start} />
            )}
        </div>
    );
}
