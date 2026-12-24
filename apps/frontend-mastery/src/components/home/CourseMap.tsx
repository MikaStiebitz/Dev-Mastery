"use client";

import { isLevelUnlocked, isCourseComplete, summarize } from "@mastery/app";
import type { CourseConfig } from "@mastery/app/defineApp";
import { Names } from "@mastery/app/Names";
import { localize } from "@mastery/app/registry";
import { courseCertificate } from "@mastery/app/certificate";
import { Award, GraduationCap, Lock, Star } from "lucide-react";
import Link from "next/link";

import { useAppProgress } from "@mastery/app/store";
import { ProCourseNote } from "@mastery/account/Pro";
import { outOf } from "@mastery/i18n/numbers";

import { frontendApp } from "~/app.config";
import { BATTLE_COURSE } from "~/content";
import { useI18n } from "~/contexts/LanguageContext";
import { levelPath, examPath } from "~/lib/levels";
import { progressStore, useHydrated } from "~/lib/progress";

const TIER_TONE = {
    beginner: "border-gm-lime-edge text-gm-lime",
    advanced: "border-gm-cyan-edge text-gm-cyan",
    pro: "border-gm-gold-edge text-gm-gold",
} as const;

/** The three courses with every level as a tile: its number, stars and whether it is open. */
export function CourseMap({ isUnlocked }: { isUnlocked: (course: CourseConfig) => boolean }) {
    const { t, language, pick, num } = useI18n();
    const progress = useAppProgress(progressStore);
    const hydrated = useHydrated();

    return (
        <div className="mt-6 grid gap-6">
            {frontendApp.courses.map(course => {
                const stats = summarize(frontendApp, progress, course);
                const levels = frontendApp.courseLevels(course);
                const open = isUnlocked(course);
                const complete = hydrated && isCourseComplete(frontendApp, progress, course);
                const certificate = hydrated ? courseCertificate(frontendApp, progress, course) : null;
                return (
                    <section
                        key={course.id}
                        aria-labelledby={`course-${course.id}`}
                        className={`gm-panel p-4 sm:p-5 ${open ? "" : "opacity-90"}`}>
                        <header className="flex flex-wrap items-start gap-3">
                            {/* Wraps the progress under the text on a phone instead of squeezing the description. */}
                            <div className="min-w-0 flex-[1_1_18rem]">
                                <p
                                    className={`inline-block rounded-full border-2 px-2.5 py-0.5 text-xs font-bold ${TIER_TONE[course.tier]}`}>
                                    {t(`tier.${course.tier}`)}
                                </p>
                                <h3
                                    id={`course-${course.id}`}
                                    className="font-display text-gm-ink mt-2 text-xl sm:text-2xl">
                                    <Names text={localize(course.title, language)} language={language} />
                                </h3>
                                {course.description && (
                                    <p className="text-gm-ink-soft mt-1 max-w-2xl text-sm">
                                        {localize(course.description, language)}
                                    </p>
                                )}
                                <ProCourseNote freeLevels={frontendApp.proFreeLevels(course.id)} className="mt-2" />
                            </div>
                            <div className="text-end">
                                <p className="text-gm-ink text-sm font-bold tabular-nums">
                                    {hydrated
                                        ? t("course.progress", { done: stats.done, total: stats.total })
                                        : outOf(0, stats.total, language)}
                                </p>
                                <div
                                    className="bg-gm-void mt-1.5 h-2 w-32 overflow-hidden rounded-full"
                                    role="progressbar"
                                    aria-valuemin={0}
                                    aria-valuemax={stats.total}
                                    aria-valuenow={hydrated ? stats.done : 0}
                                    aria-label={localize(course.title, language)}>
                                    <div
                                        className="bg-gm-lime h-full rounded-full"
                                        style={{ width: `${hydrated ? stats.percent : 0}%` }}
                                    />
                                </div>
                            </div>
                        </header>

                        {!open && (
                            <div className="mt-3 flex flex-wrap items-center gap-3">
                                <p className="text-gm-ink-dim flex min-w-0 items-center gap-2 text-sm">
                                    <Lock className="h-4 w-4 shrink-0" aria-hidden="true" />
                                    {t("course.locked")}
                                </p>
                                <button
                                    type="button"
                                    onClick={() => progressStore.openCourse(course.id)}
                                    aria-describedby={`course-${course.id}`}
                                    className="btn-arcade btn-arcade-night btn-arcade-sm">
                                    {t("course.open")}
                                </button>
                            </div>
                        )}

                        <ol className="mt-4 grid grid-cols-[repeat(auto-fill,minmax(10.5rem,1fr))] gap-2">
                            {levels.map(({ level, index }) => {
                                const record = hydrated ? progress.levels[level.id] : undefined;
                                // Battles have no order: every one is open, here as on the battles page.
                                const available =
                                    !hydrated ||
                                    course.id === BATTLE_COURSE.id ||
                                    isLevelUnlocked(frontendApp, progress, level.id);
                                const tile = (
                                    <>
                                        <span className="text-gm-ink-dim text-[11px] font-bold tabular-nums">
                                            {num(index + 1)}
                                        </span>
                                        <span className="text-gm-ink text-sm leading-snug font-semibold break-words">
                                            {pick(level.title)}
                                        </span>
                                        <span className="mt-auto flex h-4 items-center gap-0.5" aria-hidden="true">
                                            {available ? (
                                                [1, 2, 3].map(n => (
                                                    <Star
                                                        key={n}
                                                        className={`h-3.5 w-3.5 ${record && n <= record.stars ? "fill-gm-gold text-gm-gold" : "text-gm-line"}`}
                                                    />
                                                ))
                                            ) : (
                                                <Lock className="text-gm-ink-dim h-3.5 w-3.5" />
                                            )}
                                        </span>
                                    </>
                                );
                                const base =
                                    "flex h-full min-h-24 flex-col gap-1 rounded-[0.8rem] border-2 p-2.5 transition-colors duration-150";
                                return (
                                    <li key={level.id}>
                                        {available ? (
                                            <Link
                                                href={levelPath(level.id)}
                                                aria-label={`${num(index + 1)}. ${pick(level.title)}${record ? `, ${t("level.stars", { stars: record.stars })}` : ""}`}
                                                className={`${base} focus-visible:outline-gm-cyan hover:border-gm-cyan focus-visible:outline-3 ${
                                                    record
                                                        ? "border-gm-lime-edge bg-gm-night"
                                                        : "border-gm-line bg-gm-night"
                                                }`}>
                                                {tile}
                                            </Link>
                                        ) : (
                                            <div
                                                aria-label={`${num(index + 1)}. ${pick(level.title)}, ${t("course.levelLocked")}`}
                                                className={`${base} border-gm-line bg-gm-void opacity-70`}>
                                                {tile}
                                            </div>
                                        )}
                                    </li>
                                );
                            })}
                        </ol>

                        <footer className="mt-4 flex flex-wrap items-center gap-3">
                            {frontendApp.exams?.some(exam => exam.course === course.id) && (
                                <Link
                                    href={examPath(course.id)}
                                    className={`focus-visible:outline-gm-cyan inline-flex min-h-10 items-center gap-2 rounded-full border-2 px-4 text-sm font-semibold transition-colors duration-150 focus-visible:outline-3 focus-visible:outline-offset-2 ${
                                        complete
                                            ? "border-gm-gold-edge bg-gm-night text-gm-gold hover:bg-gm-deep"
                                            : "border-gm-line text-gm-ink-dim hover:text-gm-ink"
                                    }`}>
                                    <GraduationCap className="h-4 w-4" aria-hidden="true" />
                                    {t("course.exam")}
                                </Link>
                            )}
                            {certificate && (
                                <span className="text-gm-gold inline-flex items-center gap-2 text-sm font-semibold">
                                    <Award className="h-4 w-4" aria-hidden="true" />
                                    {t("course.certified")}
                                </span>
                            )}
                        </footer>
                    </section>
                );
            })}
        </div>
    );
}
