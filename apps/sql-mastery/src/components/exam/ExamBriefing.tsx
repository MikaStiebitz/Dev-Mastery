"use client";

import { ArrowRight, Check, EyeOff, Lock, Play, RotateCcw, ShieldCheck, Timer, Trophy } from "lucide-react";
import Link from "next/link";

import { useI18n } from "~/contexts/LanguageContext";
import { courseLevels, coursePath, levelPath, type Course } from "~/content";
import type { ExamPaper } from "~/content/exams";
import type { Certificate } from "~/lib/certificate";
import type { ExamRecord } from "~/lib/exam/results";
import { taskCount } from "~/lib/exam/rules";
import { nextOpenLevel, useProgress } from "~/lib/progress";

import { RecordRow } from "../sheet/Record";
import { Sheet } from "../sheet/Sheet";
import { CertificatePanel } from "./CertificatePanel";

interface ExamBriefingProps {
    course: Course;
    exam: ExamPaper;
    certificate: Certificate;
    record: ExamRecord | undefined;
    onStart: () => void;
}

/** Before the exam: what it is, its rules, and the way in; or the certificate once it is earned. */
export function ExamBriefing({ course, exam, certificate, record, onStart }: ExamBriefingProps) {
    const { t, pick } = useI18n();
    const progress = useProgress();
    const tasks = taskCount(exam);
    const values = { minutes: exam.minutes, tasks, passMark: exam.passMark };
    const locked = !certificate.levelsComplete;
    const next = nextOpenLevel(progress, course) ?? courseLevels(course)[0];

    return (
        <div className="flex flex-col gap-4 sm:gap-6">
            <header>
                <p className="level-code w-fit">{pick(course.title)}</p>
                <h1 className="font-display text-gm-ink mt-2 text-3xl leading-[1.05] [overflow-wrap:anywhere] sm:text-4xl sm:[overflow-wrap:normal]">
                    {t("exam.title")}
                </h1>
                <p className="text-gm-ink-soft mt-3 max-w-[62ch] text-base leading-relaxed sm:text-lg">
                    {t("exam.lead", values)}
                </p>
            </header>

            {certificate.earned && <CertificatePanel certificate={certificate} />}

            <Sheet
                as="section"
                label={t("exam.rules.title")}
                tab={
                    <>
                        <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                        {t("exam.rules.title")}
                    </>
                }
                meta={[t("courses.levels", { count: certificate.levelsTotal })]}
                className="overflow-hidden">
                <RecordRow label={t("exam.rules.label.time")} icon={<Timer aria-hidden="true" />}>
                    <p className="text-gm-ink-soft text-sm leading-relaxed">{t("exam.rules.time", values)}</p>
                </RecordRow>
                <RecordRow label={t("exam.rules.label.tasks")} icon={<Trophy aria-hidden="true" />}>
                    <p className="text-gm-ink-soft text-sm leading-relaxed">{t("exam.rules.tasks", values)}</p>
                </RecordRow>
                <RecordRow label={t("exam.rules.label.hints")} icon={<EyeOff aria-hidden="true" />}>
                    <p className="text-gm-ink-soft text-sm leading-relaxed">{t("exam.rules.hints")}</p>
                    <p className="text-gm-ink-soft mt-1.5 text-sm leading-relaxed">{t("exam.rules.hidden")}</p>
                </RecordRow>
                <RecordRow label={t("exam.rules.label.retake")} icon={<RotateCcw aria-hidden="true" />}>
                    <p className="text-gm-ink-soft text-sm leading-relaxed">{t("exam.rules.retake")}</p>
                </RecordRow>

                <div className="border-gm-line flex flex-col gap-3 border-t-2 px-4 py-4 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between sm:px-5">
                    {locked ? (
                        <>
                            <p className="text-gm-ink flex items-start gap-2 text-sm font-semibold">
                                <Lock className="text-gm-gold mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                                {t("exam.locked", { done: certificate.levelsDone, total: certificate.levelsTotal })}
                            </p>
                            <Link
                                href={next ? levelPath(next.level.id) : coursePath(course.id)}
                                className="btn-arcade btn-arcade-night btn-arcade-sm">
                                {t("exam.lockedAction")}
                                <ArrowRight className="h-4 w-4 rtl:rotate-180" aria-hidden="true" />
                            </Link>
                        </>
                    ) : (
                        <>
                            <p className="text-gm-ink-soft flex items-start gap-2 text-sm">
                                {record?.passed ? (
                                    <>
                                        <Check className="text-gm-lime mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                                        {t("exam.passedOn", { solved: record.bestSolved, total: record.total })}
                                    </>
                                ) : record ? (
                                    t("exam.best", {
                                        solved: record.bestSolved,
                                        total: record.total,
                                        attempts: record.attempts,
                                    })
                                ) : null}
                            </p>
                            <button
                                type="button"
                                onClick={onStart}
                                className={`btn-arcade btn-arcade-sm ${record?.passed ? "btn-arcade-night" : "btn-arcade-lime"}`}>
                                <Play className="h-4 w-4 fill-current rtl:rotate-180" aria-hidden="true" />
                                {record?.passed ? t("exam.retake") : t("exam.start")}
                            </button>
                        </>
                    )}
                </div>
            </Sheet>
        </div>
    );
}
