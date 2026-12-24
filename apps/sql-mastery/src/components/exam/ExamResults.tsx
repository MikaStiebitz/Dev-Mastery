"use client";

import { ArrowLeft, Check, RotateCcw, X } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef } from "react";

import { useI18n } from "~/contexts/LanguageContext";
import { coursePath, type Course } from "~/content";
import { findExamTask, type ExamPaper } from "~/content/exams";
import type { Certificate } from "~/lib/certificate";
import { formatClock, type ExamOutcome } from "~/lib/exam/rules";

import { Sheet } from "../sheet/Sheet";
import { CertificatePanel } from "./CertificatePanel";

interface ExamResultsProps {
    course: Course;
    exam: ExamPaper;
    outcome: ExamOutcome;
    certificate: Certificate;
    onRetry: () => void;
}

/** After the exam: passed or not, which tasks were solved, and the certificate when it is earned. */
export function ExamResults({ course, exam, outcome, certificate, onRetry }: ExamResultsProps) {
    const { t, pick, language } = useI18n();
    const tone = outcome.passed ? "text-gm-lime" : "text-gm-coral";
    // The button that led here (the last task's "See the result", "Hand in") is gone with the exam.
    // Without this the keyboard would start again at the top of the page and a screen reader would
    // say nothing about the result.
    const heading = useRef<HTMLHeadingElement>(null);
    useEffect(() => {
        heading.current?.focus({ preventScroll: true });
    }, []);

    return (
        <div className="flex flex-col gap-4 sm:gap-6">
            <header>
                <p className="level-code w-fit">
                    {pick(course.title)} · {t("exam.title")}
                </p>
                <h1
                    ref={heading}
                    tabIndex={-1}
                    className={`font-display mt-2 text-3xl leading-[1.05] outline-none sm:text-4xl ${tone}`}>
                    {outcome.passed ? t("exam.result.passed") : t("exam.result.failed")}
                </h1>
                <p className="text-gm-ink mt-3 text-base sm:text-lg">
                    {t("exam.result.score", {
                        solved: outcome.solved,
                        total: outcome.total,
                        time: formatClock(outcome.durationMs),
                    })}{" "}
                    <span className="text-gm-ink-soft">{t(`exam.result.reason.${outcome.reason}`)}</span>
                </p>
                {!outcome.passed && (
                    <p className="text-gm-ink-soft mt-1 text-sm">
                        {t("exam.result.need", { passMark: exam.passMark })}
                    </p>
                )}
            </header>

            {certificate.earned && <CertificatePanel certificate={certificate} />}

            <Sheet tab={t("exam.result.tasks")} className="overflow-hidden">
                <ol>
                    {outcome.taskIds.map((id, index) => {
                        const task = findExamTask(id)?.task;
                        const solved = outcome.solvedIds.includes(id);
                        return (
                            <li
                                key={id}
                                className="border-gm-rule grid min-h-12 grid-cols-[3.25rem_minmax(0,1fr)_auto] items-stretch border-t first:border-t-0">
                                <span className="bg-gm-gutter border-gm-line text-gm-ink-dim flex items-center justify-center border-e [font-family:var(--font-code)] text-xs">
                                    {(index + 1).toLocaleString(language)}
                                </span>
                                <span className="text-gm-ink flex items-center px-3 py-2 text-[0.9375rem] font-semibold">
                                    {task ? pick(task.title) : id}
                                </span>
                                <span
                                    className={`flex items-center gap-1.5 px-3 text-xs font-semibold ${
                                        solved ? "text-gm-lime" : "text-gm-coral"
                                    }`}>
                                    {solved ? (
                                        <Check className="h-4 w-4" strokeWidth={3} aria-hidden="true" />
                                    ) : (
                                        <X className="h-4 w-4" strokeWidth={3} aria-hidden="true" />
                                    )}
                                    <span className="[font-family:var(--font-code)]">
                                        {solved ? t("exam.result.taskSolved") : t("exam.result.taskOpen")}
                                    </span>
                                </span>
                            </li>
                        );
                    })}
                </ol>
            </Sheet>

            <div className="flex flex-col gap-3 sm:flex-row">
                <button
                    type="button"
                    onClick={onRetry}
                    className={`btn-arcade btn-arcade-sm ${outcome.passed ? "btn-arcade-night" : "btn-arcade-lime"}`}>
                    <RotateCcw className="h-4 w-4" aria-hidden="true" />
                    {t("exam.result.retry")}
                </button>
                <Link href={coursePath(course.id)} className="btn-arcade btn-arcade-night btn-arcade-sm">
                    <ArrowLeft className="h-4 w-4 rtl:rotate-180" aria-hidden="true" />
                    {t("exam.result.back")}
                </Link>
            </div>
        </div>
    );
}
