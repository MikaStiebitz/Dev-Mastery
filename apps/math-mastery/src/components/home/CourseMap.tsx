"use client";

import { isCourseUnlocked, isLevelUnlocked, summarize } from "@mastery/app";
import { Award, Check, Lock } from "lucide-react";
import Link from "next/link";

import { mathApp } from "~/app.config";
import { RichText } from "~/components/RichText";
import { StarRow } from "~/components/StarRow";
import { useI18n } from "~/contexts/LanguageContext";
import { examPath, findCourseContent, findLevelContent, levelPath } from "~/content/courses";
import { useHydrated, useProgress } from "~/lib/progress";

/** The three courses with their levels: done, open or locked, with stars and the course's exam. */
export function CourseMap() {
    const { t, pick } = useI18n();
    const progress = useProgress();
    const hydrated = useHydrated();
    // The static page knows no progress: render the first visit's state, then the real one.
    const shown = hydrated ? progress : { version: 1 as const, levels: {} };

    return (
        <section
            id="courses"
            className="container mx-auto flex scroll-mt-24 flex-col gap-10 px-4 pb-16"
            aria-labelledby="courses-heading">
            <h2 id="courses-heading" className="font-display text-gm-ink text-2xl sm:text-3xl">
                {t("courses.heading")}
            </h2>
            {mathApp.courses.map(course => {
                const summary = summarize(mathApp, shown, course);
                const open = isCourseUnlocked(mathApp, shown, course);
                const examResult = shown.exams?.[course.id];
                return (
                    <div key={course.id} id={`course-${course.id}`} className="flex scroll-mt-24 flex-col gap-4">
                        <header className="flex flex-wrap items-end justify-between gap-3">
                            <div className="max-w-2xl">
                                <p className="text-gm-cyan text-xs font-bold tracking-wide uppercase">
                                    {t(`tier.${course.tier}`)}
                                    <span className="text-gm-ink-dim">
                                        {" "}
                                        · {pick(findCourseContent(course.id)?.stage ?? { en: "", de: "" })}
                                    </span>
                                </p>
                                <h3 className="font-display text-gm-ink text-xl">{pick(course.title)}</h3>
                                {course.description && (
                                    <p className="text-gm-ink-soft mt-1 text-sm">{pick(course.description)}</p>
                                )}
                            </div>
                            <div className="flex items-center gap-3 text-sm">
                                <span className="text-gm-ink-dim tabular-nums">
                                    {t("courses.progress", { done: summary.done, total: summary.total })}
                                </span>
                                <Link
                                    href={examPath(course.id)}
                                    className="border-gm-line bg-gm-night text-gm-ink-soft hover:border-gm-gold-edge hover:text-gm-gold focus-visible:outline-gm-cyan inline-flex items-center gap-1.5 rounded-full border-2 px-3 py-1.5 font-semibold transition-colors duration-150 focus-visible:outline-3 focus-visible:outline-offset-2">
                                    <Award className="h-4 w-4" aria-hidden="true" />
                                    {examResult
                                        ? t("courses.examPassed", { percent: examResult.percent })
                                        : t("courses.exam")}
                                </Link>
                            </div>
                        </header>
                        {!open && <p className="text-gm-ink-dim text-sm">{t("courses.locked")}</p>}
                        <ol className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                            {mathApp.courseLevels(course).map(({ level, index }) => {
                                const record = shown.levels[level.id];
                                const unlocked = isLevelUnlocked(mathApp, shown, level.id);
                                const detail = unlocked ? (
                                    <>
                                        <span className="flex items-center justify-between gap-2">
                                            <span className="text-gm-ink-dim text-xs font-bold tabular-nums">
                                                {index + 1}
                                            </span>
                                            {record ? (
                                                <span className="flex items-center gap-1.5">
                                                    <Check className="text-gm-lime h-4 w-4" aria-hidden="true" />
                                                    <StarRow
                                                        stars={record.stars}
                                                        size="h-3.5 w-3.5"
                                                        label={t("level.stars", { n: record.stars })}
                                                    />
                                                </span>
                                            ) : null}
                                        </span>
                                        <span className="text-gm-ink font-semibold">{pick(level.title)}</span>
                                        <span className="text-gm-ink-dim text-xs leading-snug">
                                            <RichText
                                                text={pick(
                                                    findLevelContent(level.id)?.level.summary ?? { en: "", de: "" },
                                                )}
                                            />
                                        </span>
                                    </>
                                ) : (
                                    <>
                                        <span className="flex items-center justify-between gap-2">
                                            <span className="text-gm-ink-dim text-xs font-bold tabular-nums">
                                                {index + 1}
                                            </span>
                                            <Lock
                                                className="text-gm-ink-dim h-4 w-4"
                                                aria-label={t("courses.levelLocked")}
                                            />
                                        </span>
                                        <span className="text-gm-ink-soft font-semibold">{pick(level.title)}</span>
                                    </>
                                );
                                const base =
                                    "flex min-h-28 flex-col gap-1.5 rounded-[0.85rem] border-2 p-3 transition-colors duration-150";
                                return (
                                    <li key={level.id}>
                                        {unlocked ? (
                                            <Link
                                                href={levelPath(level.id)}
                                                className={`${base} focus-visible:outline-gm-cyan h-full focus-visible:outline-3 focus-visible:outline-offset-2 ${
                                                    record
                                                        ? "border-gm-lime-edge bg-gm-night hover:border-gm-lime"
                                                        : "border-gm-line bg-gm-night hover:border-gm-cyan"
                                                }`}>
                                                {detail}
                                            </Link>
                                        ) : (
                                            <div className={`${base} border-gm-line bg-gm-void h-full opacity-70`}>
                                                {detail}
                                            </div>
                                        )}
                                    </li>
                                );
                            })}
                        </ol>
                    </div>
                );
            })}
        </section>
    );
}
