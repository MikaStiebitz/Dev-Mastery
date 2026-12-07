"use client";

import { isCourseComplete, summarize } from "@mastery/app/progress";
import { useAppProgress } from "@mastery/app/store";
import { ArrowLeft, Award, Check, Clock, Lock, RotateCcw } from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";

import { apiApp } from "~/app.config";
import { PageLayout } from "~/components/layout/PageLayout";
import { RichText } from "~/components/RichText";
import { EXAM_PASS_PERCENT, findCourseContent, findExam } from "~/content";
import type { ExamDef, ExamTask } from "~/content/types";
import { useI18n } from "~/contexts/LanguageContext";
import { progressStore, useHydrated } from "~/lib/progress";

import { ExamTaskView } from "./ExamTaskView";

type Phase = { name: "intro" } | { name: "running"; tasks: ExamTask[]; startedAt: number; attempt: number } | { name: "result"; tasks: ExamTask[]; solved: Record<string, boolean> };

/** One task per slot, picked at random: every attempt is a different paper. */
export function drawExam(exam: ExamDef, random: () => number = Math.random): ExamTask[] {
    const slots = [...new Set(exam.pool.map(task => task.slot))].sort((a, b) => a - b);
    return slots.map(slot => {
        const options = exam.pool.filter(task => task.slot === slot);
        return options[Math.floor(random() * options.length)]!;
    });
}

export function scoreExam(tasks: readonly ExamTask[], solved: Record<string, boolean>) {
    const total = tasks.reduce((sum, task) => sum + task.points, 0);
    const points = tasks.reduce((sum, task) => sum + (solved[task.id] ? task.points : 0), 0);
    return { points, total, percent: total === 0 ? 0 : Math.round((points / total) * 100) };
}

function clock(seconds: number) {
    const safe = Math.max(0, seconds);
    return `${Math.floor(safe / 60)}:${String(safe % 60).padStart(2, "0")}`;
}

export function ExamPage({ courseId }: { courseId: string }) {
    const { t, pick } = useI18n();
    const progress = useAppProgress(progressStore);
    const hydrated = useHydrated();
    const course = findCourseContent(courseId);
    const exam = findExam(courseId);
    const config = apiApp.findCourse(courseId);
    const [phase, setPhase] = useState<Phase>({ name: "intro" });
    const [active, setActive] = useState(0);
    const [now, setNow] = useState(() => Date.now());
    const solvedRef = useRef<Record<string, boolean>>({});

    const report = useCallback((id: string, complete: boolean) => {
        solvedRef.current = { ...solvedRef.current, [id]: complete };
    }, []);

    const finish = useCallback(
        (tasks: ExamTask[]) => {
            const solved = { ...solvedRef.current };
            const score = scoreExam(tasks, solved);
            progressStore.recordExam(courseId, score.percent);
            setPhase({ name: "result", tasks, solved });
        },
        [courseId],
    );

    const running = phase.name === "running" ? phase : null;
    const limit = (exam?.minutes ?? 0) * 60;
    const remaining = running ? limit - Math.floor((now - running.startedAt) / 1000) : limit;

    // The clock: one tick a second, and the paper is handed in when it reaches zero.
    useEffect(() => {
        if (!running) return;
        const timer = setInterval(() => setNow(Date.now()), 1000);
        return () => clearInterval(timer);
    }, [running]);
    useEffect(() => {
        if (running && remaining <= 0) finish(running.tasks);
    }, [running, remaining, finish]);

    if (!course || !exam || !config) {
        return (
            <PageLayout>
                <p className="container mx-auto px-4 py-20 text-center">{t("exam.unknown")}</p>
            </PageLayout>
        );
    }

    const complete = hydrated && isCourseComplete(apiApp, progress, config);
    const left = summarize(apiApp, progress, config);
    const best = progress.exams?.[courseId];

    const start = () => {
        solvedRef.current = {};
        setActive(0);
        const attempt = (running?.attempt ?? 0) + 1;
        setNow(Date.now());
        setPhase({ name: "running", tasks: drawExam(exam), startedAt: Date.now(), attempt });
    };

    return (
        <PageLayout>
            <div className="container mx-auto px-4 py-8 sm:py-12">
                <div className="mx-auto max-w-6xl">
                    <Link
                        href={`/#course-${courseId}`}
                        className="text-gm-ink-soft hover:text-gm-ink focus-visible:outline-gm-cyan -ms-1 inline-flex min-h-11 items-center gap-2 rounded-lg px-1 text-sm font-semibold focus-visible:outline-3 focus-visible:outline-offset-2">
                        <ArrowLeft className="h-4 w-4 rtl:rotate-180" aria-hidden="true" />
                        {pick(course.title)}
                    </Link>
                    <h1 className="font-display text-gm-ink mt-2 text-[clamp(1.7rem,4vw,2.6rem)] leading-[1.05] [text-wrap:balance]">
                        {t("exam.title", { course: pick(course.title) })}
                    </h1>

                    {!hydrated ? (
                        <div className="gm-panel mt-6 h-48 animate-pulse motion-reduce:animate-none" aria-hidden="true" />
                    ) : !complete ? (
                        <div className="gm-panel mt-6 flex max-w-3xl flex-col items-start gap-3 p-6" role="status">
                            <Lock className="text-gm-ink-dim h-6 w-6" aria-hidden="true" />
                            <h2 className="font-display text-gm-ink text-xl">{t("exam.locked.title")}</h2>
                            <p className="text-gm-ink-soft">{t("exam.locked.body", { left: left.total - left.done })}</p>
                            <Link href={`/#course-${courseId}`} className="btn-arcade btn-arcade-cyan btn-arcade-sm">
                                {t("exam.locked.go")}
                            </Link>
                        </div>
                    ) : phase.name === "intro" ? (
                        <div className="gm-panel mt-6 max-w-3xl p-6">
                            <p className="text-gm-ink leading-relaxed">
                                <RichText text={pick(exam.intro)} />
                            </p>
                            <p className="text-gm-ink-soft mt-3 text-sm">
                                {t("exam.rules", { minutes: exam.minutes, pass: EXAM_PASS_PERCENT, count: exam.pool.length > 0 ? drawExam(exam).length : 0 })}
                            </p>
                            {best && <p className="text-gm-gold mt-4 font-bold">{t("exam.best", { percent: best.percent })}</p>}
                            <button type="button" onClick={start} className="btn-arcade btn-arcade-lime mt-6">
                                {best ? t("exam.retake") : t("exam.start")}
                            </button>
                        </div>
                    ) : phase.name === "running" ? (
                        <div className="mt-6 grid gap-4" key={phase.attempt}>
                            <div className="gm-panel flex flex-wrap items-center justify-between gap-3 p-3">
                                <nav className="flex flex-wrap gap-2" aria-label={t("exam.tasks")}>
                                    {phase.tasks.map((task, index) => (
                                        <button
                                            key={task.id}
                                            type="button"
                                            onClick={() => setActive(index)}
                                            aria-current={active === index}
                                            className={`focus-visible:outline-gm-cyan min-h-10 cursor-pointer rounded-full border-2 px-4 text-sm font-bold focus-visible:outline-3 focus-visible:outline-offset-2 ${
                                                active === index ? "border-gm-cyan-edge bg-gm-cyan text-gm-void" : "border-gm-line bg-gm-night text-gm-ink hover:border-gm-grape-hi"
                                            }`}>
                                            {t("exam.task", { index: index + 1 })}
                                        </button>
                                    ))}
                                </nav>
                                <div className="flex items-center gap-3">
                                    <span
                                        className={`inline-flex items-center gap-1.5 font-[family-name:var(--font-code)] text-sm font-bold tabular-nums ${remaining <= 60 ? "text-gm-coral" : "text-gm-ink"}`}
                                        role="timer"
                                        aria-label={t("exam.timeLeft")}>
                                        <Clock className="h-4 w-4" aria-hidden="true" />
                                        {clock(remaining)}
                                    </span>
                                    <button type="button" onClick={() => finish(phase.tasks)} className="btn-arcade btn-arcade-lime btn-arcade-sm">
                                        <Check className="h-4 w-4" aria-hidden="true" />
                                        {t("exam.submit")}
                                    </button>
                                </div>
                            </div>
                            {phase.tasks.map((task, index) => (
                                <div key={task.id} hidden={active !== index}>
                                    <ExamTaskView task={task} onResult={report} />
                                </div>
                            ))}
                        </div>
                    ) : (
                        <ExamResult courseId={courseId} tasks={phase.tasks} solved={phase.solved} onRetry={start} />
                    )}
                </div>
            </div>
        </PageLayout>
    );
}

function ExamResult({ courseId, tasks, solved, onRetry }: { courseId: string; tasks: ExamTask[]; solved: Record<string, boolean>; onRetry: () => void }) {
    const { t, pick } = useI18n();
    const score = scoreExam(tasks, solved);
    const passed = score.percent >= EXAM_PASS_PERCENT;
    return (
        <div className="mt-6 grid max-w-3xl gap-6">
            <div className={`gm-panel p-6 text-center ${passed ? "border-gm-lime-edge" : "border-gm-coral-edge"}`} role="status">
                <p className={`font-display text-3xl ${passed ? "text-gm-lime" : "text-gm-coral"}`}>{passed ? t("exam.result.passed") : t("exam.result.failed")}</p>
                <p className="text-gm-ink mt-2 text-lg">{t("exam.result.score", { points: score.points, total: score.total, percent: score.percent })}</p>
                <p className="text-gm-ink-dim mt-1 text-sm">{t("exam.result.need", { pass: EXAM_PASS_PERCENT })}</p>
                <div className="mt-5 flex flex-wrap justify-center gap-3">
                    {passed && (
                        <Link href={`/certificate/${courseId}/`} className="btn-arcade btn-arcade-gold btn-arcade-sm">
                            <Award className="h-4 w-4" aria-hidden="true" />
                            {t("exam.result.certificate")}
                        </Link>
                    )}
                    <button type="button" onClick={onRetry} className="btn-arcade btn-arcade-night btn-arcade-sm">
                        <RotateCcw className="h-4 w-4" aria-hidden="true" />
                        {t("exam.result.again")}
                    </button>
                    <Link href={`/#course-${courseId}`} className="btn-arcade btn-arcade-night btn-arcade-sm">
                        {t("exam.result.course")}
                    </Link>
                </div>
            </div>
            <section aria-labelledby="exam-review">
                <h2 id="exam-review" className="font-display text-gm-ink text-xl">
                    {t("exam.result.review")}
                </h2>
                <ol className="mt-4 grid gap-3">
                    {tasks.map(task => (
                        <li key={task.id} className={`gm-panel flex items-start gap-3 p-4 ${solved[task.id] ? "" : "border-gm-coral-edge"}`}>
                            <span
                                aria-hidden="true"
                                className={`mt-0.5 grid h-6 w-6 shrink-0 place-items-center rounded-full border-2 text-xs font-bold ${solved[task.id] ? "border-gm-lime-edge bg-gm-lime text-gm-void" : "border-gm-coral-edge bg-gm-coral text-gm-void"}`}>
                                {solved[task.id] ? "✓" : "×"}
                            </span>
                            <span>
                                <span className="text-gm-ink block font-bold">{pick(task.title)}</span>
                                <span className="text-gm-ink-soft block text-sm">
                                    <RichText text={pick(task.goal)} />
                                </span>
                                <span className="text-gm-ink-dim block text-xs">
                                    {solved[task.id] ? t("exam.result.got", { count: task.points }) : t("exam.result.missed", { count: task.points })}
                                </span>
                            </span>
                        </li>
                    ))}
                </ol>
            </section>
        </div>
    );
}
