"use client";

import { courseCertificate } from "@mastery/app";
import { separator } from "@mastery/i18n/languages";
import { ArrowLeft, ArrowRight, Check, RotateCcw, X } from "lucide-react";
import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";

import { rustApp } from "~/app.config";
import { Diagnostic } from "~/components/code/Diagnostic";
import { CertificatePanel } from "~/components/exam/CertificatePanel";
import { RichText } from "~/components/RichText";
import { TaskWidget } from "~/components/tasks/TaskWidget";
import { useI18n } from "~/contexts/LanguageContext";
import { findCourseContent } from "~/content/courses";
import { isLocalized, type Text } from "~/content/types";
import { emptyAnswer, isAttempted, solutionAnswer, type Answer } from "~/lib/check";
import { drawExam, EXAM_SIZE, gradeExam, readExamRun, writeExamRun, type ExamGrade, type ExamTask } from "~/lib/exam";
import { recordExamOutcome, useExamResults } from "~/lib/examResults";
import { progressStore, useProgress } from "~/lib/progress";

type Phase = "briefing" | "run" | "results";

const NO_CHANGE = () => {};

/** What the learner had answered, for the review: a text, or code as it is ("" deletes lines). Null where a line cannot say it. */
function answerText({ task }: ExamTask, answer: Answer | undefined): Text | null {
    if (!answer || answer.kind !== task.kind) return null;
    if (task.kind === "choice" && answer.kind === "choice") return task.options[answer.index]?.label ?? null;
    if (task.kind === "fix" && answer.kind === "fix") return task.options[answer.index]?.code.trim() ?? null;
    if (answer.kind === "blank") return answer.values.join("  ·  ");
    return null;
}

/** The final exam of one course: briefing, the sheet (no feedback until the end), results with a review. */
export function ExamRunner({ courseId }: { courseId: string }) {
    const { t, language, plural, list, pick } = useI18n();
    const course = findCourseContent(courseId);
    const config = rustApp.findCourse(courseId);
    const exam = rustApp.exams?.find(entry => entry.course === courseId);
    const progress = useProgress();
    const results = useExamResults();
    const [phase, setPhase] = useState<Phase>("briefing");
    const [tasks, setTasks] = useState<ExamTask[]>([]);
    const [answers, setAnswers] = useState<Record<string, Answer>>({});
    const [index, setIndex] = useState(0);
    const [grade, setGrade] = useState<ExamGrade | null>(null);
    const [resumed, setResumed] = useState(false);
    const startedAt = useMemo(() => ({ at: 0 }), []);
    const heading = useRef<HTMLHeadingElement>(null);
    /** True once the learner pressed something: only then does a new screen take the keyboard focus. */
    const moved = useRef(false);

    // After a reload in the middle of an exam: the same sheet, the same answers, the same task.
    useEffect(() => {
        if (!course) return;
        const saved = readExamRun(course);
        if (!saved) return;
        startedAt.at = saved.startedAt;
        setTasks(saved.tasks);
        setAnswers(saved.answers);
        setIndex(saved.index);
        setResumed(true);
        setPhase("run");
    }, [course, startedAt]);

    useEffect(() => {
        if (phase !== "run" || tasks.length === 0) return;
        writeExamRun({ course: courseId, tasks, answers, index, startedAt: startedAt.at });
    }, [phase, courseId, tasks, answers, index, startedAt]);

    useEffect(() => {
        if (moved.current) heading.current?.focus();
    }, [phase, index]);

    if (!course || !config || !exam) return null;
    const record = results[courseId];
    const certificate = courseCertificate(rustApp, progress, config);
    const levelsLeft = rustApp.courseLevels(config).filter(entry => !progress.levels[entry.level.id]).length;

    const start = () => {
        moved.current = true;
        const sheet = drawExam(course, Date.now(), record?.lastTaskIds ?? []);
        setTasks(sheet);
        setAnswers(Object.fromEntries(sheet.map(entry => [entry.id, emptyAnswer(entry.task)])));
        setIndex(0);
        setGrade(null);
        setResumed(false);
        startedAt.at = Date.now();
        setPhase("run");
    };

    const finish = () => {
        moved.current = true;
        const result = gradeExam(tasks, answers, exam.passPercent);
        recordExamOutcome({
            course: courseId,
            solved: result.solved,
            total: result.total,
            passed: result.passed,
            taskIds: tasks.map(entry => entry.id),
            finishedAt: Date.now(),
        });
        progressStore.recordExam(courseId, result.percent);
        writeExamRun(null);
        setGrade(result);
        setPhase("results");
    };

    const go = (next: number) => {
        moved.current = true;
        setResumed(false);
        setIndex(next);
    };

    const title = pick(course.title);

    if (phase === "briefing") {
        return (
            <div className="mx-auto flex max-w-2xl flex-col gap-5">
                <h1 className="font-display text-gm-ink text-2xl sm:text-3xl">{t("exam.title", { course: title })}</h1>
                <ul className="text-gm-ink-soft flex list-disc flex-col gap-2 ps-5 text-sm leading-relaxed">
                    <li>
                        {t("exam.rule.tasks", {
                            n: Math.min(EXAM_SIZE, course.levels.flatMap(level => level.tasks).length),
                        })}
                    </li>
                    <li>{t("exam.rule.pass", { percent: exam.passPercent })}</li>
                    <li>{t("exam.rule.noFeedback")}</li>
                    <li>{t("exam.rule.retake")}</li>
                </ul>
                {levelsLeft > 0 && (
                    <p className="border-gm-gold-edge bg-gm-gold/10 text-gm-ink-soft rounded-[0.85rem] border-2 p-3 text-sm">
                        {plural("exam.levelsLeft", levelsLeft)}
                    </p>
                )}
                {record && (
                    <p className="text-gm-ink-dim text-sm">
                        {plural("exam.best", record.attempts, { solved: record.bestSolved, total: record.total })}
                        {record.passed ? `${separator(language)}${t("exam.passedBefore")}` : ""}
                    </p>
                )}
                <div className="flex flex-wrap gap-3">
                    <button type="button" className="btn-arcade btn-arcade-lime" onClick={start}>
                        {record ? t("exam.retake") : t("exam.start")}
                        <ArrowRight className="h-4 w-4 rtl:rotate-180" aria-hidden="true" />
                    </button>
                    <Link href="/exam/" className="btn-arcade btn-arcade-night">
                        {t("exam.all")}
                    </Link>
                </div>
                {certificate && <CertificatePanel certificate={certificate} courseTitle={title} />}
            </div>
        );
    }

    if (phase === "run") {
        const current = tasks[index]!;
        const answered = tasks.filter(entry => isAttempted(entry.task, answers[entry.id]!)).length;
        const lastTask = index === tasks.length - 1;
        return (
            <div className="mx-auto flex max-w-3xl flex-col gap-5">
                <header className="flex flex-wrap items-center justify-between gap-2">
                    <h1 className="font-display text-gm-ink text-xl">{t("exam.title", { course: title })}</h1>
                    <p className="text-gm-ink-dim text-sm tabular-nums">
                        {t("exam.progress", { n: index + 1, total: tasks.length, answered })}
                    </p>
                </header>
                {resumed && (
                    <p
                        role="status"
                        className="border-gm-gold-edge bg-gm-gold/10 text-gm-ink-soft rounded-[0.85rem] border-2 p-3 text-sm">
                        {t("exam.resumed")}
                    </p>
                )}
                <section className="gm-panel flex flex-col gap-4 rounded-[1rem] p-4 sm:p-6" aria-labelledby="exam-task">
                    <h2
                        id="exam-task"
                        ref={heading}
                        tabIndex={-1}
                        className="text-gm-ink text-lg leading-snug font-semibold outline-none">
                        <RichText text={pick(current.task.prompt)} />
                    </h2>
                    {current.task.kind === "fix" && <Diagnostic message={current.task.error} />}
                    <TaskWidget
                        key={current.id}
                        task={current.task}
                        answer={answers[current.id]!}
                        onChange={answer => setAnswers(previous => ({ ...previous, [current.id]: answer }))}
                        locked={false}
                        grade={null}
                        labelledBy="exam-task"
                    />
                </section>
                <div className="flex flex-wrap items-center gap-3">
                    <button
                        type="button"
                        className="btn-arcade btn-arcade-night"
                        disabled={index === 0}
                        onClick={() => go(index - 1)}>
                        <ArrowLeft className="h-4 w-4 rtl:rotate-180" aria-hidden="true" />
                        {t("exam.previous")}
                    </button>
                    {lastTask ? (
                        <button type="button" className="btn-arcade btn-arcade-lime" onClick={finish}>
                            <Check className="h-4 w-4" aria-hidden="true" />
                            {answered < tasks.length
                                ? t("exam.finishOpen", { n: tasks.length - answered })
                                : t("exam.finish")}
                        </button>
                    ) : (
                        <button type="button" className="btn-arcade btn-arcade-lime" onClick={() => go(index + 1)}>
                            {t("exam.next")}
                            <ArrowRight className="h-4 w-4 rtl:rotate-180" aria-hidden="true" />
                        </button>
                    )}
                    {!lastTask && answered === tasks.length && (
                        <button type="button" className="btn-arcade btn-arcade-gold btn-arcade-sm" onClick={finish}>
                            {t("exam.finish")}
                        </button>
                    )}
                </div>
            </div>
        );
    }

    return (
        <div className="mx-auto flex max-w-3xl flex-col gap-6">
            <section className="gm-panel flex flex-col items-center gap-3 rounded-[1rem] p-8 text-center">
                <h1
                    ref={heading}
                    tabIndex={-1}
                    className={`font-display text-3xl outline-none ${grade?.passed ? "text-gm-lime" : "text-gm-coral"}`}>
                    {grade?.passed ? t("exam.result.passed") : t("exam.result.failed")}
                </h1>
                <p className="text-gm-ink text-5xl font-bold tabular-nums">
                    {t("exam.result.percent", { percent: grade?.percent ?? 0 })}
                </p>
                <p className="text-gm-ink-soft text-sm">
                    {t("exam.result.score", {
                        solved: grade?.solved ?? 0,
                        total: grade?.total ?? 0,
                        pass: exam.passPercent,
                    })}
                </p>
                <div className="mt-2 flex flex-wrap justify-center gap-3">
                    <button type="button" className="btn-arcade btn-arcade-lime" onClick={start}>
                        <RotateCcw className="h-4 w-4" aria-hidden="true" />
                        {t("exam.retake")}
                    </button>
                    <Link href="/exam/" className="btn-arcade btn-arcade-night">
                        {t("exam.all")}
                    </Link>
                </div>
            </section>

            {grade?.passed && levelsLeft > 0 && (
                <p className="border-gm-gold-edge bg-gm-gold/10 text-gm-ink-soft rounded-[0.85rem] border-2 p-3 text-sm">
                    {plural("exam.certificateNeedsLevels", levelsLeft)}
                </p>
            )}
            {certificate && <CertificatePanel certificate={certificate} courseTitle={title} />}

            <section aria-labelledby="review-heading" className="flex flex-col gap-3">
                <h2 id="review-heading" className="font-display text-gm-ink text-xl">
                    {t("exam.review")}
                </h2>
                <ol className="flex flex-col gap-3">
                    {tasks.map((entry, position) => {
                        const ok = grade?.correct[position] === true;
                        const given = answers[entry.id];
                        const attempted = given ? isAttempted(entry.task, given) : false;
                        const yours = attempted ? answerText(entry, given) : null;
                        const pickedLines =
                            attempted && given?.kind === "lines" ? [...given.lines].sort((a, b) => a - b) : [];
                        return (
                            <li
                                key={entry.id}
                                className={`flex flex-col gap-3 rounded-[0.85rem] border-2 p-4 ${
                                    ok ? "border-gm-lime-edge bg-gm-lime/5" : "border-gm-coral-edge bg-gm-coral/5"
                                }`}>
                                <p className="flex items-start gap-2 font-semibold">
                                    {ok ? (
                                        <Check
                                            className="text-gm-lime mt-0.5 h-4 w-4 shrink-0"
                                            aria-label={t("exam.review.right")}
                                        />
                                    ) : (
                                        <X
                                            className="text-gm-coral mt-0.5 h-4 w-4 shrink-0"
                                            aria-label={t("exam.review.wrong")}
                                        />
                                    )}
                                    <span id={`review-${position}`}>
                                        <RichText text={pick(entry.task.prompt)} />
                                    </span>
                                </p>
                                {!ok && (
                                    <p className="text-gm-ink-soft text-sm">
                                        <span className="text-gm-coral font-semibold">{t("exam.review.yours")}: </span>
                                        {!attempted ? (
                                            t("exam.review.none")
                                        ) : pickedLines.length > 0 ? (
                                            plural("exam.review.lines", pickedLines.length, {
                                                lines: list(pickedLines.map(String)),
                                            })
                                        ) : yours === "" ? (
                                            t("task.fix.delete")
                                        ) : yours && isLocalized(yours) ? (
                                            <RichText text={pick(yours)} />
                                        ) : yours ? (
                                            <code className="rs-code whitespace-pre-wrap">{yours}</code>
                                        ) : (
                                            t("exam.review.order")
                                        )}
                                    </p>
                                )}
                                <details open={!ok} className="group">
                                    <summary className="text-gm-cyan hover:text-gm-ink focus-visible:outline-gm-cyan cursor-pointer rounded text-sm font-semibold focus-visible:outline-2 focus-visible:outline-offset-2">
                                        {ok ? t("exam.review.show") : t("exam.review.solution")}
                                    </summary>
                                    <div className="mt-3 flex flex-col gap-3">
                                        {entry.task.kind === "fix" && <Diagnostic message={entry.task.error} />}
                                        <TaskWidget
                                            task={entry.task}
                                            answer={solutionAnswer(entry.task)}
                                            onChange={NO_CHANGE}
                                            locked
                                            grade={{ correct: true }}
                                            labelledBy={`review-${position}`}
                                        />
                                    </div>
                                </details>
                                <p className="text-gm-ink-soft text-sm leading-relaxed">
                                    <RichText text={pick(entry.task.explain)} />
                                </p>
                                {!ok && (
                                    <p className="text-xs">
                                        <Link
                                            href={`/levels/${entry.levelId}/`}
                                            className="text-gm-cyan hover:text-gm-ink focus-visible:outline-gm-cyan rounded font-semibold focus-visible:outline-2">
                                            {t("exam.review.level")}
                                        </Link>
                                    </p>
                                )}
                            </li>
                        );
                    })}
                </ol>
            </section>
        </div>
    );
}
