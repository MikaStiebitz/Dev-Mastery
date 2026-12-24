"use client";

import { courseCertificate } from "@mastery/app";
import { separator } from "@mastery/i18n/languages";
import { ArrowLeft, ArrowRight, Check, RotateCcw, X } from "lucide-react";
import Link from "next/link";
import { useMemo, useState } from "react";

import { mathApp } from "~/app.config";
import { CertificatePanel } from "~/components/exam/CertificatePanel";
import { CalculatorDock } from "~/components/math/Calculator";
import { FigureView } from "~/components/math/FigureView";
import { RichText } from "~/components/RichText";
import { TaskWidget } from "~/components/tasks/TaskWidget";
import { useI18n } from "~/contexts/LanguageContext";
import { calculatorAllowed, findCourseContent } from "~/content/courses";
import { emptyAnswer, isAnswered, type Answer } from "~/lib/check";
import { drawExam, EXAM_SIZE, gradeExam, type ExamGrade, type ExamTask } from "~/lib/exam";
import { recordExamOutcome, useExamResults } from "~/lib/examResults";
import { progressStore, useProgress } from "~/lib/progress";

type Phase = "briefing" | "run" | "results";

/** The final exam of one course: briefing, the sheet (no feedback until the end), results with a review. */
export function ExamRunner({ courseId }: { courseId: string }) {
    const { t, language, pick } = useI18n();
    const course = findCourseContent(courseId);
    const config = mathApp.findCourse(courseId);
    const exam = mathApp.exams?.find(entry => entry.course === courseId);
    const progress = useProgress();
    const results = useExamResults();
    const [phase, setPhase] = useState<Phase>("briefing");
    const [tasks, setTasks] = useState<ExamTask[]>([]);
    const [answers, setAnswers] = useState<Record<string, Answer>>({});
    const [index, setIndex] = useState(0);
    const [grade, setGrade] = useState<ExamGrade | null>(null);
    const startedAt = useMemo(() => ({ at: 0 }), []);

    if (!course || !config || !exam) return null;
    const record = results[courseId];
    const certificate = courseCertificate(mathApp, progress, config);
    const levelsLeft = mathApp.courseLevels(config).filter(entry => !progress.levels[entry.level.id]).length;

    const start = () => {
        const sheet = drawExam(course, Date.now(), record?.lastTaskIds ?? []);
        setTasks(sheet);
        setAnswers(Object.fromEntries(sheet.map(entry => [entry.id, emptyAnswer(entry.task)])));
        setIndex(0);
        setGrade(null);
        startedAt.at = Date.now();
        setPhase("run");
    };

    const finish = () => {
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
        setGrade(result);
        setPhase("results");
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
                    <li>{calculatorAllowed(course) ? t("exam.rule.calculator") : t("exam.rule.noCalculator")}</li>
                </ul>
                {levelsLeft > 0 && (
                    <p className="border-gm-gold-edge bg-gm-gold/10 text-gm-ink-soft rounded-[0.85rem] border-2 p-3 text-sm">
                        {t("exam.levelsLeft", { n: levelsLeft })}
                    </p>
                )}
                {record && (
                    <p className="text-gm-ink-dim text-sm">
                        {t("exam.best", { solved: record.bestSolved, total: record.total, attempts: record.attempts })}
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
        const answered = tasks.filter(entry => isAnswered(entry.task, answers[entry.id]!)).length;
        const lastTask = index === tasks.length - 1;
        return (
            <div className="mx-auto flex max-w-3xl flex-col gap-5">
                <header className="flex flex-wrap items-center justify-between gap-2">
                    <h1 className="font-display text-gm-ink text-xl">{t("exam.title", { course: title })}</h1>
                    <div className="flex items-center gap-3">
                        <p className="text-gm-ink-dim text-sm tabular-nums">
                            {t("exam.progress", { n: index + 1, total: tasks.length, answered })}
                        </p>
                        {calculatorAllowed(course) && <CalculatorDock />}
                    </div>
                </header>
                <section className="gm-panel flex flex-col gap-4 rounded-[1rem] p-4 sm:p-6" aria-labelledby="exam-task">
                    <h2 id="exam-task" className="text-gm-ink text-lg leading-snug font-semibold">
                        <RichText text={pick(current.task.prompt)} />
                    </h2>
                    {current.task.figure && <FigureView figure={current.task.figure} />}
                    <TaskWidget
                        key={current.id}
                        task={current.task}
                        answer={answers[current.id]!}
                        onChange={answer => setAnswers(previous => ({ ...previous, [current.id]: answer }))}
                        locked={false}
                        grade={null}
                    />
                </section>
                <div className="flex flex-wrap items-center gap-3">
                    <button
                        type="button"
                        className="btn-arcade btn-arcade-night"
                        disabled={index === 0}
                        onClick={() => setIndex(index - 1)}>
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
                        <button
                            type="button"
                            className="btn-arcade btn-arcade-lime"
                            onClick={() => setIndex(index + 1)}>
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
            <section
                className={`gm-panel flex flex-col items-center gap-3 rounded-[1rem] p-8 text-center ${
                    grade?.passed ? "" : ""
                }`}
                aria-live="polite">
                <h1 className={`font-display text-3xl ${grade?.passed ? "text-gm-lime" : "text-gm-coral"}`}>
                    {grade?.passed ? t("exam.result.passed") : t("exam.result.failed")}
                </h1>
                <p className="text-gm-ink text-5xl font-bold tabular-nums">
                    {grade && t("exam.result.percent", { percent: grade.percent })}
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
                    {t("exam.certificateNeedsLevels", { n: levelsLeft })}
                </p>
            )}
            {certificate && <CertificatePanel certificate={certificate} courseTitle={title} />}

            <section aria-labelledby="review-heading" className="flex flex-col gap-3">
                <h2 id="review-heading" className="font-display text-gm-ink text-xl">
                    {t("exam.review")}
                </h2>
                <ol className="flex flex-col gap-3">
                    {tasks.map((entry, position) => {
                        const ok = grade?.correct[position];
                        return (
                            <li
                                key={entry.id}
                                className={`rounded-[0.85rem] border-2 p-4 ${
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
                                    <span>
                                        <RichText text={pick(entry.task.prompt)} />
                                    </span>
                                </p>
                                {!ok && (
                                    <div className="text-gm-ink-soft mt-2 ps-6 text-sm leading-relaxed">
                                        <RichText text={pick(entry.task.explain)} />
                                    </div>
                                )}
                                {!ok && (
                                    <p className="mt-2 ps-6 text-xs">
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
