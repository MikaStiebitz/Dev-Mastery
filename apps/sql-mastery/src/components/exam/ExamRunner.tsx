"use client";

import { useCallback, useMemo, useRef, useState } from "react";

import { useI18n } from "~/contexts/LanguageContext";
import type { Course } from "~/content";
import type { ExamPaper, ExamTask } from "~/content/exams";
import {
    markSolved,
    nextUnsolvedIndex,
    saveJournals,
    type ExamAttempt,
    type ExamEndReason,
    type ExamJournals,
} from "~/lib/exam/rules";

import { ExamHud } from "./ExamHud";
import { ExamTaskPanel } from "./ExamTaskPanel";

interface ExamRunnerProps {
    course: Course;
    exam: ExamPaper;
    attempt: ExamAttempt;
    tasks: ExamTask[];
    initialJournals: ExamJournals;
    updateAttempt: (change: (attempt: ExamAttempt) => ExamAttempt) => void;
    /** False once another tab has taken the attempt over; nothing is saved then. */
    isCurrent: () => boolean;
    onFinish: (reason: ExamEndReason) => void;
}

/** The exam while it runs: the bar with the tasks and the clock, and the task on screen. */
export function ExamRunner({
    course,
    exam,
    attempt,
    tasks,
    initialJournals,
    updateAttempt,
    isCurrent,
    onFinish,
}: ExamRunnerProps) {
    const { t, pick } = useI18n();
    const journals = useRef<ExamJournals>({ ...initialJournals });
    /** Bumped when a task's journal changes, so switching back to it replays the latest one. */
    const [, setVersion] = useState(0);

    const onJournal = useCallback(
        (taskId: string, scripts: string[]) => {
            if (!isCurrent()) return;
            journals.current = { ...journals.current, [taskId]: scripts };
            saveJournals(attempt.course, journals.current);
            setVersion(version => version + 1);
        },
        [attempt.course, isCurrent],
    );

    const onSolved = useCallback(
        (taskId: string) => updateAttempt(current => markSolved(current, taskId, Date.now())),
        [updateAttempt],
    );

    const select = useCallback(
        (index: number) => {
            updateAttempt(current => (current.current === index ? current : { ...current, current: index }));
            window.scrollTo({ top: 0 });
        },
        [updateAttempt],
    );

    const timeUp = useCallback(() => onFinish("timeout"), [onFinish]);
    const submit = useCallback(() => onFinish("submitted"), [onFinish]);

    const hudTasks = useMemo(
        () => tasks.map(task => ({ id: task.id, title: pick(task.title), solved: attempt.solved.includes(task.id) })),
        [tasks, attempt.solved, pick],
    );

    const task = tasks[attempt.current];
    if (!task) return null;
    const nextIndex = nextUnsolvedIndex(attempt);
    const next = () => (nextIndex === null ? onFinish("completed") : select(nextIndex));

    return (
        <>
            <ExamHud
                tasks={hudTasks}
                current={attempt.current}
                startedAt={attempt.startedAt}
                limitMs={attempt.limitMs}
                passMark={exam.passMark}
                onSelect={select}
                onSubmit={submit}
                onTimeUp={timeUp}
            />
            <div className="container mx-auto p-3 sm:p-4">
                <h1 className="sr-only">{t("exam.pageTitle", { course: pick(course.title) })}</h1>
                <ExamTaskPanel
                    key={task.id}
                    course={course}
                    task={task}
                    index={attempt.current}
                    total={tasks.length}
                    solved={attempt.solved.includes(task.id)}
                    journal={journals.current[task.id] ?? []}
                    onJournal={onJournal}
                    onSolved={onSolved}
                    onNext={next}
                    nextLabel={nextIndex === null ? t("exam.task.finish") : t("exam.task.next")}
                    allSolved={nextIndex === null}
                />
            </div>
        </>
    );
}
