"use client";

import { isCourseComplete, isCourseUnlocked, isLevelUnlocked, nextOpenLevel, summarize } from "@mastery/app/progress";
import { useAppProgress } from "@mastery/app/store";
import { createAppTranslator } from "@mastery/app/strings";
import { Award, Check, ClipboardCheck, Lock } from "lucide-react";
import Link from "next/link";
import { ProCourseNote } from "@mastery/account/Pro";

import { agenticApp } from "~/app.config";
import { StarRow } from "~/components/StarRow";
import { COURSES, EXAM_PASS_PERCENT, examPath, levelPath } from "~/content";
import { useI18n } from "~/contexts/LanguageContext";
import { KIND_ICONS, kindKey } from "~/lib/levels";
import { progressStore, useHydrated } from "~/lib/progress";

const COURSE_ACCENT: Record<string, string> = {
    beginner: "border-gm-lime-edge",
    advanced: "border-gm-cyan-edge",
    pro: "border-gm-grape-hi",
    toolbox: "border-gm-gold-edge",
    review: "border-gm-coral-edge",
};

/** The courses with their levels, the exam and the certificate. */
export function CourseMap() {
    const { t, pick, language } = useI18n();
    const progress = useAppProgress(progressStore);
    const hydrated = useHydrated();
    const tier = createAppTranslator(language);

    return (
        <div className="mt-10 grid gap-6 md:grid-cols-2 md:items-start xl:grid-cols-3">
            {COURSES.map(course => {
                const config = agenticApp.findCourse(course.id)!;
                const unlocked = isCourseUnlocked(agenticApp, progress, config);
                const complete = isCourseComplete(agenticApp, progress, config);
                const sum = summarize(agenticApp, progress, config);
                const next = nextOpenLevel(agenticApp, progress, config);
                const examResult = progress.exams?.[course.id];
                const passed = examResult !== undefined && examResult.percent >= EXAM_PASS_PERCENT;
                const started = sum.done > 0;
                const first = course.levels[0]!;
                const required = agenticApp.requiredCourse(config);
                return (
                    <section
                        key={course.id}
                        id={`course-${course.id}`}
                        aria-labelledby={`title-${course.id}`}
                        className={`bg-gm-night scroll-mt-24 rounded-[1.4rem] border-2 p-5 sm:p-6 ${COURSE_ACCENT[course.id] ?? "border-gm-line"} ${
                            unlocked ? "" : "opacity-90"
                        }`}>
                        <p className="text-gm-cyan text-xs font-bold tracking-wider uppercase">
                            {tier(`tier.${course.tier}`)}
                        </p>
                        <h3 id={`title-${course.id}`} className="font-display text-gm-ink mt-1 text-2xl leading-tight">
                            {pick(course.title)}
                        </h3>
                        <p className="text-gm-ink-soft mt-2 text-sm leading-relaxed">{pick(course.description)}</p>
                        <ProCourseNote freeLevels={agenticApp.proFreeLevels(course.id)} className="mt-2" />

                        <div className="mt-4">
                            <div className="text-gm-ink-dim flex items-center justify-between text-xs font-semibold tabular-nums">
                                <span>{t("course.progress", { done: hydrated ? sum.done : 0, total: sum.total })}</span>
                                <span>{t("course.stars", { stars: hydrated ? sum.stars : 0, max: sum.maxStars })}</span>
                            </div>
                            <div
                                className="bg-gm-void border-gm-line mt-1.5 h-3 overflow-hidden rounded-full border-2"
                                role="progressbar"
                                aria-valuemin={0}
                                aria-valuemax={100}
                                aria-valuenow={hydrated ? sum.percent : 0}
                                aria-label={t("course.progress", { done: hydrated ? sum.done : 0, total: sum.total })}>
                                <div
                                    className="bg-gm-lime h-full rounded-full transition-[width] duration-500 motion-reduce:transition-none"
                                    style={{ width: `${hydrated ? sum.percent : 0}%` }}
                                />
                            </div>
                        </div>

                        <ol className="mt-4 grid gap-1.5">
                            {course.levels.map(level => {
                                const record = progress.levels[level.id];
                                const open = hydrated && isLevelUnlocked(agenticApp, progress, level.id);
                                const isNext = hydrated && next?.level.id === level.id && unlocked;
                                const Icon = KIND_ICONS[kindKey(level)];
                                const body = (
                                    <>
                                        <span
                                            className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full border-2 ${
                                                record
                                                    ? "border-gm-lime-edge bg-gm-lime text-gm-void"
                                                    : isNext
                                                      ? "border-gm-cyan-edge bg-gm-cyan text-gm-void"
                                                      : "border-gm-line bg-gm-deep text-gm-ink-dim"
                                            }`}>
                                            {record ? (
                                                <Check className="h-4 w-4" strokeWidth={3} aria-hidden="true" />
                                            ) : open ? (
                                                <Icon className="h-4 w-4" aria-hidden="true" />
                                            ) : (
                                                <Lock className="h-3.5 w-3.5" aria-hidden="true" />
                                            )}
                                        </span>
                                        <span className="min-w-0 flex-1">
                                            <span className="text-gm-ink block text-sm leading-snug font-semibold">
                                                {pick(level.title)}
                                            </span>
                                            <span className="text-gm-ink-dim block text-xs">
                                                {t(`kind.${kindKey(level)}`)}
                                            </span>
                                        </span>
                                        {record && (
                                            <StarRow
                                                stars={record.stars}
                                                label={t("stars.label", { count: record.stars })}
                                            />
                                        )}
                                        {!record && isNext && (
                                            <span className="text-gm-cyan shrink-0 text-xs font-bold">
                                                {t("course.status.next")}
                                            </span>
                                        )}
                                    </>
                                );
                                const row = "flex items-center gap-3 rounded-[0.85rem] px-2 py-1.5";
                                return (
                                    <li key={level.id}>
                                        {open || record ? (
                                            <Link
                                                href={levelPath(level.id)}
                                                className={`${row} focus-visible:outline-gm-cyan hover:bg-gm-deep transition-colors duration-150 focus-visible:outline-3 focus-visible:-outline-offset-2 ${
                                                    isNext ? "bg-gm-deep" : ""
                                                }`}>
                                                {body}
                                            </Link>
                                        ) : (
                                            <div className={`${row} opacity-60`} aria-disabled="true">
                                                {body}
                                            </div>
                                        )}
                                    </li>
                                );
                            })}
                        </ol>

                        <div className="border-gm-line mt-4 grid gap-2 border-t-2 pt-4">
                            {!unlocked ? (
                                <>
                                    <p className="text-gm-ink-dim flex items-center gap-2 text-sm">
                                        <Lock className="h-4 w-4 shrink-0" aria-hidden="true" />
                                        {t("course.locked", { course: required ? pick(required.title) : "" })}
                                    </p>
                                    <button
                                        type="button"
                                        onClick={() => progressStore.openCourse(course.id)}
                                        className="btn-arcade btn-arcade-night btn-arcade-sm">
                                        {t("course.open")}
                                    </button>
                                </>
                            ) : (
                                <Link
                                    href={levelPath(next ? next.level.id : first.id)}
                                    className={`btn-arcade btn-arcade-sm ${started ? "btn-arcade-lime" : "btn-arcade-cyan"}`}>
                                    {complete ? t("course.review") : started ? t("course.continue") : t("course.start")}
                                </Link>
                            )}

                            {complete ? (
                                <Link
                                    href={examPath(course.id)}
                                    className="text-gm-ink hover:text-gm-cyan focus-visible:outline-gm-cyan inline-flex min-h-11 items-center gap-2 rounded-lg text-sm font-semibold focus-visible:outline-3 focus-visible:outline-offset-2">
                                    <ClipboardCheck className="text-gm-cyan h-4 w-4" aria-hidden="true" />
                                    {passed
                                        ? t("course.examPassed", { percent: examResult!.percent })
                                        : t("course.exam")}
                                </Link>
                            ) : (
                                <p className="text-gm-ink-dim flex items-center gap-2 text-xs">
                                    <ClipboardCheck className="h-4 w-4 shrink-0" aria-hidden="true" />
                                    {t("course.examLocked")}
                                </p>
                            )}
                            {passed && (
                                <Link
                                    href={`/certificate/${course.id}/`}
                                    className="text-gm-ink hover:text-gm-gold focus-visible:outline-gm-cyan inline-flex min-h-11 items-center gap-2 rounded-lg text-sm font-semibold focus-visible:outline-3 focus-visible:outline-offset-2">
                                    <Award className="text-gm-gold h-4 w-4" aria-hidden="true" />
                                    {t("course.certificate")}
                                </Link>
                            )}
                        </div>
                    </section>
                );
            })}
        </div>
    );
}
