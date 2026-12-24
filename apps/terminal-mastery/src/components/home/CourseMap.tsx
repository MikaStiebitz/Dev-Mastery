"use client";

import { courseCertificate } from "@mastery/app/certificate";
import { isCourseComplete, isCourseUnlocked, isLevelUnlocked, nextOpenLevel, summarize } from "@mastery/app/progress";
import { Award, Check, ClipboardCheck, Lock, Play, Unlock } from "lucide-react";
import Link from "next/link";
import { ProCourseNote } from "@mastery/account/Pro";

import { terminalApp } from "~/app.config";
import { RichText } from "~/components/RichText";
import { StarRow } from "~/components/StarRow";
import { useI18n } from "~/contexts/LanguageContext";
import { examPath, levelPath } from "~/lib/levelPaths";
import { progressStore, useProgress } from "~/lib/progress";

/** All three courses, each with its level map, lock state, exam and certificate. */
export function CourseMap() {
    const { t, pick, num } = useI18n();
    const progress = useProgress();

    return (
        <section id="courses" className="container mx-auto scroll-mt-20 px-4 py-12" aria-labelledby="courses-title">
            <h2 id="courses-title" className="font-display text-gm-ink text-2xl sm:text-3xl">
                {t("courses.title")}
            </h2>
            <p className="text-gm-ink-soft mt-2 max-w-2xl">
                <RichText text={t("courses.intro")} />
            </p>
            <div className="mt-8 flex flex-col gap-6">
                {terminalApp.courses.map(course => {
                    const entries = terminalApp.courseLevels(course);
                    const unlocked = isCourseUnlocked(terminalApp, progress, course);
                    const complete = isCourseComplete(terminalApp, progress, course);
                    const stats = summarize(terminalApp, progress, course);
                    const next = nextOpenLevel(terminalApp, progress, course);
                    const required = terminalApp.requiredCourse(course);
                    const certificate = courseCertificate(terminalApp, progress, course);
                    const exam = terminalApp.exams?.find(entry => entry.course === course.id);
                    const examResult = progress.exams?.[course.id];
                    const started = stats.done > 0;
                    return (
                        <article key={course.id} className="gm-panel p-5 sm:p-6" aria-labelledby={`course-${course.id}`}>
                            <header className="flex flex-wrap items-start gap-x-4 gap-y-3">
                                <div className="me-auto min-w-0">
                                    <p className="text-gm-cyan text-xs font-bold tracking-wide uppercase">{t(`tier.${course.tier}`)}</p>
                                    <h3 id={`course-${course.id}`} className="font-display text-gm-ink text-xl">
                                        {pick(course.title)}
                                    </h3>
                                    {course.description ? <p className="text-gm-ink-soft mt-1 max-w-xl text-sm">{pick(course.description)}</p> : null}
                                    <ProCourseNote freeLevels={terminalApp.proFreeLevels(course.id)} className="mt-2" />
                                </div>
                                <div className="flex flex-col gap-1 text-sm md:items-end">
                                    <span className="text-gm-ink-soft font-semibold">{t("course.done", { done: stats.done, total: stats.total })}</span>
                                    <span className="text-gm-ink-dim text-xs">{t("course.levels", { count: stats.total })}</span>
                                </div>
                            </header>

                            <div className="bg-gm-deep mt-4 h-2 overflow-hidden rounded-full" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={stats.percent} aria-label={pick(course.title)}>
                                <div className="bg-gm-lime h-full rounded-full transition-[width] duration-300" style={{ width: `${stats.percent}%` }} />
                            </div>

                            {unlocked ? (
                                <ol className="mt-5 grid grid-cols-[repeat(auto-fill,minmax(14rem,1fr))] gap-2" role="list">
                                    {entries.map(entry => {
                                        const record = progress.levels[entry.level.id];
                                        const open = isLevelUnlocked(terminalApp, progress, entry.level.id);
                                        const isNext = next?.level.id === entry.level.id;
                                        const body = (
                                            <>
                                                <span className="text-gm-ink-dim w-6 shrink-0 text-xs font-bold">{num(entry.index + 1)}</span>
                                                <span className="min-w-0 flex-1 text-sm leading-snug font-semibold break-words" title={pick(entry.level.title)}>{pick(entry.level.title)}</span>
                                                {record ? <StarRow stars={record.stars} label={t("level.solved.stars", { stars: record.stars })} className="shrink-0 [&_svg]:h-3 [&_svg]:w-3" /> : open ? isNext ? <Play className="text-gm-lime h-4 w-4 shrink-0" aria-hidden="true" /> : null : <Lock className="text-gm-ink-dim h-3.5 w-3.5 shrink-0" aria-hidden="true" />}
                                            </>
                                        );
                                        const base = "flex min-h-11 w-full items-center gap-1.5 rounded-[0.85rem] border-2 px-3 py-2";
                                        return (
                                            <li key={entry.level.id} className="flex">
                                                {open ? (
                                                    <Link
                                                        href={levelPath(entry.level.id)}
                                                        className={`${base} focus-visible:outline-gm-cyan transition-colors duration-150 focus-visible:outline-3 focus-visible:outline-offset-2 ${
                                                            record ? "border-gm-lime-edge/60 bg-gm-deep text-gm-ink" : isNext ? "border-gm-lime-edge bg-gm-deep text-gm-ink" : "border-gm-line bg-gm-deep text-gm-ink-soft hover:border-gm-cyan"
                                                        }`}>
                                                        {body}
                                                    </Link>
                                                ) : (
                                                    <span className={`${base} border-gm-line/60 text-gm-ink-dim cursor-not-allowed`} aria-disabled="true" title={t("course.levelLocked")}>
                                                        {body}
                                                    </span>
                                                )}
                                            </li>
                                        );
                                    })}
                                </ol>
                            ) : (
                                <div className="mt-5 flex flex-wrap items-center gap-3">
                                    <Lock className="text-gm-gold h-5 w-5" aria-hidden="true" />
                                    <p className="text-gm-ink-soft text-sm">{t("course.locked", { course: required ? pick(required.title) : "" })}</p>
                                    <button type="button" onClick={() => progressStore.openCourse(course.id)} className="btn-arcade btn-arcade-night btn-arcade-sm">
                                        <Unlock className="h-4 w-4" aria-hidden="true" />
                                        {t("course.open")}
                                    </button>
                                </div>
                            )}

                            <footer className="mt-5 flex flex-wrap items-center gap-3">
                                {unlocked && next ? (
                                    <Link href={levelPath(next.level.id)} className="btn-arcade btn-arcade-lime btn-arcade-sm">
                                        <Play className="h-4 w-4" aria-hidden="true" />
                                        {started ? t("course.continue") : t("course.start")}
                                    </Link>
                                ) : null}
                                {exam ? (
                                    complete ? (
                                        <Link href={examPath(course.id)} className="btn-arcade btn-arcade-grape btn-arcade-sm">
                                            <ClipboardCheck className="h-4 w-4" aria-hidden="true" />
                                            {examResult
                                                ? t("course.examResult", { percent: examResult.percent })
                                                : t("course.exam")}
                                        </Link>
                                    ) : (
                                        <span className="text-gm-ink-dim inline-flex items-center gap-1.5 text-sm">
                                            <ClipboardCheck className="h-4 w-4" aria-hidden="true" />
                                            {t("course.exam")}
                                        </span>
                                    )
                                ) : null}
                                {certificate ? (
                                    <Link href="/achievements/#certificates" className="text-gm-gold inline-flex items-center gap-1.5 text-sm font-semibold">
                                        <Award className="h-4 w-4" aria-hidden="true" />
                                        {t("course.certificate")}
                                    </Link>
                                ) : complete && !exam ? (
                                    <span className="text-gm-lime inline-flex items-center gap-1.5 text-sm font-semibold">
                                        <Check className="h-4 w-4" aria-hidden="true" />
                                        {t("level.courseDone")}
                                    </span>
                                ) : null}
                            </footer>
                        </article>
                    );
                })}
            </div>
        </section>
    );
}
