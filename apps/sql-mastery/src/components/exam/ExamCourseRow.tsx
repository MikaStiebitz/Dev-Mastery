"use client";

import { Award, Check, Lock, Play } from "lucide-react";
import Link from "next/link";

import { useI18n } from "~/contexts/LanguageContext";
import type { Course } from "~/content";
import { examPath, findExam } from "~/content/exams";
import { getCertificate } from "~/lib/certificate";
import { useExamResults } from "~/lib/exam/results";
import { taskCount } from "~/lib/exam/rules";
import { EMPTY_PROGRESS, useHydrated, useProgress } from "~/lib/progress";

/**
 * The last row of a course's stage map: the final exam, and the certificate behind it. Locked until
 * every level is done; then the way in; once passed, the way to the certificate.
 */
export function ExamCourseRow({ course }: { course: Course }) {
    const { t } = useI18n();
    const hydrated = useHydrated();
    const progress = useProgress();
    const results = useExamResults();
    const exam = findExam(course.id);
    if (!exam) return null;

    const certificate = getCertificate(course, hydrated ? progress : EMPTY_PROGRESS, hydrated ? results : {});
    const state = certificate.earned ? "passed" : certificate.levelsComplete ? "ready" : "locked";
    const values = { minutes: exam.minutes, tasks: taskCount(exam), total: certificate.levelsTotal };

    return (
        <section
            aria-labelledby={`exam-row-${course.id}`}
            className="border-gm-line grid grid-cols-[3rem_minmax(0,1fr)] border-t-2 sm:grid-cols-[4rem_minmax(0,1fr)]">
            <div
                className={`bg-gm-gutter border-gm-line flex flex-col items-center gap-1.5 border-e pt-6 ${
                    state === "passed"
                        ? "text-gm-lime"
                        : state === "ready"
                          ? "mark-amber text-gm-cyan"
                          : "text-gm-ink-dim"
                }`}>
                <Award className="h-5 w-5" aria-hidden="true" />
                {state === "passed" && <Check className="h-4 w-4" strokeWidth={3} aria-hidden="true" />}
                {state === "locked" && <Lock className="h-3.5 w-3.5" aria-hidden="true" />}
            </div>
            <div className="flex min-w-0 flex-wrap items-center justify-between gap-x-6 gap-y-3 px-4 py-5 sm:px-6 sm:py-6">
                <div className="min-w-0 flex-1 basis-[18rem]">
                    <h3
                        id={`exam-row-${course.id}`}
                        className={`font-display text-[clamp(1.25rem,3.4vw,1.75rem)] leading-[1.05] ${
                            state === "locked" ? "text-gm-ink-soft" : "text-gm-ink"
                        }`}>
                        {t("exam.title")}
                    </h3>
                    <p className="text-gm-ink-soft mt-2 max-w-[56ch] text-[0.9375rem] leading-relaxed sm:text-base">
                        {state === "passed"
                            ? t("exam.row.passed", {
                                  solved: certificate.exam?.solved ?? 0,
                                  total: certificate.exam?.total ?? 0,
                              })
                            : state === "ready"
                              ? t("exam.row.ready", values)
                              : t("exam.row.locked", values)}
                    </p>
                </div>
                <Link
                    href={examPath(course.id)}
                    className={`btn-arcade btn-arcade-sm shrink-0 ${state === "ready" ? "btn-arcade-lime" : "btn-arcade-night"}`}>
                    {state === "passed" ? (
                        <Award className="h-4 w-4" aria-hidden="true" />
                    ) : state === "ready" ? (
                        <Play className="h-4 w-4 fill-current rtl:rotate-180" aria-hidden="true" />
                    ) : (
                        <Lock className="h-4 w-4" aria-hidden="true" />
                    )}
                    {state === "passed"
                        ? t("exam.row.certificate")
                        : state === "ready"
                          ? t("exam.row.start")
                          : t("exam.title")}
                </Link>
            </div>
        </section>
    );
}
