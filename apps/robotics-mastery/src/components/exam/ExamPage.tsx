"use client";

import { isCourseComplete, summarize } from "@mastery/app/progress";
import { useAppProgress } from "@mastery/app/store";
import { ArrowLeft, Award, Lock, RotateCcw } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";

import { roboticsApp } from "~/app.config";
import { PageLayout } from "~/components/layout/PageLayout";
import { QuestionCard } from "~/components/level/QuestionCard";
import { RichText } from "~/components/RichText";
import { EXAM_PASS_PERCENT, EXAM_QUESTIONS, findCourseContent, type Question } from "~/content";
import { useI18n } from "~/contexts/LanguageContext";
import { isAnswerCorrect, shuffled } from "~/lib/exercises";
import { progressStore, useHydrated } from "~/lib/progress";

type Phase =
    | { name: "intro" }
    | { name: "running"; questions: Question[]; seed: string }
    | { name: "result"; questions: Question[]; answers: number[][]; seed: string };

/** Picks the questions of one attempt: a fresh draw from the pool every time. */
export function drawExam(pool: readonly Question[], seed: string, count = EXAM_QUESTIONS): Question[] {
    return shuffled(pool, seed).slice(0, count);
}

export function scoreExam(questions: readonly Question[], answers: readonly (readonly number[])[]) {
    const right = questions.filter((question, index) => isAnswerCorrect(question, answers[index] ?? [])).length;
    return {
        right,
        count: questions.length,
        percent: questions.length === 0 ? 0 : Math.round((right / questions.length) * 100),
    };
}

export function ExamPage({ courseId }: { courseId: string }) {
    const { t, pick } = useI18n();
    const progress = useAppProgress(progressStore);
    const hydrated = useHydrated();
    const course = findCourseContent(courseId);
    const config = roboticsApp.findCourse(courseId);
    const [phase, setPhase] = useState<Phase>({ name: "intro" });
    const [index, setIndex] = useState(0);
    const [answers, setAnswers] = useState<number[][]>([]);

    if (!course || !config) {
        return (
            <PageLayout>
                <p className="container mx-auto px-4 py-20 text-center">{t("exam.unknown")}</p>
            </PageLayout>
        );
    }

    const complete = hydrated && isCourseComplete(roboticsApp, progress, config);
    const left = summarize(roboticsApp, progress, config);
    const best = progress.exams?.[courseId];

    const start = () => {
        const seed = `${Date.now()}-${Math.random()}`;
        setPhase({ name: "running", questions: drawExam(course.exam, seed), seed });
        setIndex(0);
        setAnswers([]);
    };

    const answer = (picked: number[]) => setAnswers(current => Object.assign([...current], { [index]: picked }));

    const next = () => {
        if (phase.name !== "running") return;
        if (index < phase.questions.length - 1) {
            setIndex(index + 1);
            return;
        }
        const score = scoreExam(phase.questions, answers);
        progressStore.recordExam(courseId, score.percent);
        setPhase({ name: "result", questions: phase.questions, answers, seed: phase.seed });
    };

    return (
        <PageLayout>
            <div className="container mx-auto px-4 py-8 sm:py-12">
                <div className="mx-auto max-w-3xl">
                    <Link
                        href={`/#course-${courseId}`}
                        className="text-gm-ink-soft hover:text-gm-ink focus-visible:outline-gm-cyan -ms-1 inline-flex min-h-11 items-center gap-2 rounded-lg px-1 text-sm font-semibold focus-visible:outline-3 focus-visible:outline-offset-2">
                        <ArrowLeft className="h-4 w-4 rtl:rotate-180" aria-hidden="true" />
                        {pick(course.title)}
                    </Link>
                    <h1 className="font-display text-gm-ink mt-2 text-[clamp(1.7rem,4vw,2.6rem)] leading-[1.05] [text-wrap:balance] [overflow-wrap:anywhere] hyphens-auto">
                        {t("exam.title", { course: pick(course.title) })}
                    </h1>

                    {!hydrated ? (
                        <div
                            className="gm-panel mt-6 h-48 animate-pulse motion-reduce:animate-none"
                            aria-hidden="true"
                        />
                    ) : !complete ? (
                        <div className="gm-panel mt-6 flex flex-col items-start gap-3 p-6" role="status">
                            <Lock className="text-gm-ink-dim h-6 w-6" aria-hidden="true" />
                            <h2 className="font-display text-gm-ink text-xl">{t("exam.locked.title")}</h2>
                            <p className="text-gm-ink-soft">
                                {t("exam.locked.body", { left: left.total - left.done })}
                            </p>
                            <Link href={`/#course-${courseId}`} className="btn-arcade btn-arcade-cyan btn-arcade-sm">
                                {t("exam.locked.go")}
                            </Link>
                        </div>
                    ) : phase.name === "intro" ? (
                        <div className="gm-panel mt-6 p-6">
                            <p className="text-gm-ink leading-relaxed">
                                {t("exam.intro", { count: EXAM_QUESTIONS, pass: EXAM_PASS_PERCENT })}
                            </p>
                            <p className="text-gm-ink-soft mt-2 text-sm">{t("exam.rules")}</p>
                            {best && (
                                <p className="text-gm-gold mt-4 font-bold">
                                    {t("exam.best", { percent: best.percent })}
                                </p>
                            )}
                            <button type="button" onClick={start} className="btn-arcade btn-arcade-lime mt-6">
                                {best ? t("exam.retake") : t("exam.start")}
                            </button>
                        </div>
                    ) : phase.name === "running" ? (
                        <div className="gm-panel mt-6 p-5 sm:p-7">
                            <div className="mb-4 flex items-center justify-between gap-3">
                                <p className="text-gm-ink-dim text-sm font-semibold tabular-nums">
                                    {t("exam.progress", { index: index + 1, count: phase.questions.length })}
                                </p>
                                <div
                                    className="bg-gm-void border-gm-line h-2.5 w-32 overflow-hidden rounded-full border-2"
                                    role="progressbar"
                                    aria-valuemin={0}
                                    aria-valuemax={phase.questions.length}
                                    aria-valuenow={index + 1}
                                    aria-label={t("exam.progress", {
                                        index: index + 1,
                                        count: phase.questions.length,
                                    })}>
                                    <div
                                        className="bg-gm-cyan h-full"
                                        style={{ width: `${((index + 1) / phase.questions.length) * 100}%` }}
                                    />
                                </div>
                            </div>
                            <QuestionCard
                                key={phase.questions[index]!.id}
                                question={phase.questions[index]!}
                                seed={phase.seed}
                                picked={answers[index] ?? []}
                                onChange={answer}
                                focusOnMount
                            />
                            <div className="mt-6 flex items-center justify-end gap-3">
                                {(answers[index] ?? []).length === 0 && (
                                    <span className="text-gm-ink-dim text-sm">{t("exam.unanswered")}</span>
                                )}
                                <button
                                    type="button"
                                    onClick={next}
                                    disabled={(answers[index] ?? []).length === 0}
                                    className="btn-arcade btn-arcade-lime btn-arcade-sm">
                                    {index === phase.questions.length - 1 ? t("exam.submit") : t("exam.next")}
                                </button>
                            </div>
                        </div>
                    ) : (
                        <ExamResult
                            courseId={courseId}
                            questions={phase.questions}
                            answers={phase.answers}
                            seed={phase.seed}
                            onRetry={start}
                        />
                    )}
                </div>
            </div>
        </PageLayout>
    );
}

function ExamResult({
    courseId,
    questions,
    answers,
    seed,
    onRetry,
}: {
    courseId: string;
    questions: Question[];
    answers: number[][];
    seed: string;
    onRetry: () => void;
}) {
    const { t, pick } = useI18n();
    const score = scoreExam(questions, answers);
    const passed = score.percent >= EXAM_PASS_PERCENT;
    // The submit button is gone now: put the keyboard focus on the verdict.
    const verdict = useRef<HTMLDivElement>(null);
    useEffect(() => {
        verdict.current?.focus();
    }, []);
    return (
        <div className="mt-6 grid gap-6">
            <div
                ref={verdict}
                tabIndex={-1}
                className={`gm-panel p-6 text-center outline-none ${passed ? "border-gm-lime-edge" : "border-gm-coral-edge"}`}
                role="status">
                <p className={`font-display text-3xl ${passed ? "text-gm-lime" : "text-gm-coral"}`}>
                    {passed ? t("exam.result.passed") : t("exam.result.failed")}
                </p>
                <p className="text-gm-ink mt-2 text-lg">
                    {t("exam.result.score", { right: score.right, count: score.count, percent: score.percent })}
                </p>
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
                <ol className="mt-4 grid gap-4">
                    {questions.map((question, index) => {
                        const ok = isAnswerCorrect(question, answers[index] ?? []);
                        return (
                            <li key={question.id} className={`gm-panel p-5 ${ok ? "" : "border-gm-coral-edge"}`}>
                                <QuestionCard
                                    question={question}
                                    seed={seed}
                                    picked={answers[index] ?? []}
                                    onChange={() => {}}
                                    revealed
                                    disabled
                                />
                                <p className="text-gm-ink-soft mt-4 text-sm leading-relaxed">
                                    <RichText text={pick(question.explain)} />
                                </p>
                            </li>
                        );
                    })}
                </ol>
            </section>
        </div>
    );
}
