"use client";

import {
    currentCourse,
    isCourseUnlocked,
    isLevelUnlocked,
    nextOpenLevel,
    summarize,
    type CourseConfig,
    type LevelConfig,
    type AppProgress,
    type Tier,
} from "@mastery/app";
import { isRightToLeft } from "@mastery/i18n/languages";
import { Award, Check, ChevronDown, Lock, Play } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { ProCourseNote } from "@mastery/account/Pro";

import { mathApp } from "~/app.config";
import { RichText } from "~/components/RichText";
import { StarRow } from "~/components/StarRow";
import { useI18n } from "~/contexts/LanguageContext";
import { COURSES, examPath, findCourseContent, findLevelContent, levelPath } from "~/content/courses";
import { useHydrated, useProgress } from "~/lib/progress";

const TIERS: readonly Tier[] = ["beginner", "advanced", "pro"];

const SECTION_COUNT = COURSES.reduce((sum, course) => sum + course.sections.length, 0);

/**
 * All courses on one screen: a topic picker, then three stages, each course a row with its progress
 * that opens to its levels, sorted into the course's topics. The course to continue is open; the
 * others stay folded until asked for.
 */
export function CourseMap() {
    const { t, pick } = useI18n();
    const progress = useProgress();
    const hydrated = useHydrated();
    // The static page knows no progress: render the first visit's state, then the real one.
    const shown = hydrated ? progress : { version: 1 as const, levels: {} };
    const current = currentCourse(mathApp, shown);
    const [open, setOpen] = useState<Record<string, boolean>>({ [mathApp.courses[0]!.id]: true });
    const [touched, setTouched] = useState(false);

    // Once the saved progress is known, open the course to continue (or the one the address names).
    useEffect(() => {
        if (!hydrated || touched) return;
        const named = /^#course-(.+)$/.exec(window.location.hash)?.[1];
        const target = mathApp.courses.find(course => course.id === named) ?? current;
        setOpen({ [target.id]: true });
    }, [hydrated, touched, current]);

    const toggle = (course: CourseConfig) => {
        setTouched(true);
        setOpen(state => ({ ...state, [course.id]: !state[course.id] }));
    };
    const allOpen = mathApp.courses.every(course => open[course.id]);
    const total = summarize(mathApp, shown);

    return (
        <section
            id="courses"
            className="container mx-auto flex scroll-mt-24 flex-col gap-8 px-4 pb-16"
            aria-labelledby="courses-heading">
            <header className="flex flex-wrap items-end justify-between gap-x-6 gap-y-3">
                <div>
                    <h2 id="courses-heading" className="font-display text-gm-ink text-2xl sm:text-3xl">
                        {t("courses.heading")}
                    </h2>
                    <p className="text-gm-ink-soft mt-1 text-sm">
                        {t("courses.overview", {
                            courses: mathApp.courses.length,
                            sections: SECTION_COUNT,
                            levels: total.total,
                            done: total.done,
                        })}
                    </p>
                </div>
                <button
                    type="button"
                    onClick={() => {
                        setTouched(true);
                        setOpen(allOpen ? {} : Object.fromEntries(mathApp.courses.map(course => [course.id, true])));
                    }}
                    className="text-gm-ink-soft hover:text-gm-ink focus-visible:outline-gm-cyan rounded-md text-sm font-semibold underline underline-offset-4 focus-visible:outline-3 focus-visible:outline-offset-2">
                    {allOpen ? t("courses.collapseAll") : t("courses.expandAll")}
                </button>
            </header>

            <nav aria-label={t("courses.topics")} className="flex flex-wrap items-center gap-2">
                <span className="text-gm-ink-dim me-1 text-sm font-semibold" aria-hidden="true">
                    {t("courses.topics")}
                </span>
                {COURSES.map(course => (
                    <a
                        key={course.id}
                        href={`#course-${course.id}`}
                        onClick={() => {
                            // Only open: folding the others here would move the target while the page scrolls to it.
                            setTouched(true);
                            setOpen(state => ({ ...state, [course.id]: true }));
                        }}
                        className="border-gm-line bg-gm-night text-gm-ink-soft hover:border-gm-cyan hover:text-gm-ink focus-visible:outline-gm-cyan rounded-full border-2 px-3 py-1 text-sm font-semibold transition-colors duration-150 focus-visible:outline-3 focus-visible:outline-offset-2">
                        {pick(course.topic)}
                    </a>
                ))}
            </nav>

            {TIERS.map(tier => {
                const courses = mathApp.courses.filter(course => course.tier === tier);
                if (!courses.length) return null;
                return (
                    <div key={tier} className="flex flex-col gap-3">
                        <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                            <h3 className="font-display text-gm-cyan text-lg">{t(`tier.${tier}`)}</h3>
                            <p className="text-gm-ink-dim text-sm">{t(`courses.tier.${tier}`)}</p>
                        </div>
                        {courses.map(course => (
                            <CourseRow
                                key={course.id}
                                course={course}
                                expanded={Boolean(open[course.id])}
                                isCurrent={hydrated && course.id === current.id}
                                onToggle={() => toggle(course)}
                            />
                        ))}
                    </div>
                );
            })}
        </section>
    );
}

function CourseRow({
    course,
    expanded,
    isCurrent,
    onToggle,
}: {
    course: CourseConfig;
    expanded: boolean;
    isCurrent: boolean;
    onToggle: () => void;
}) {
    const { t, pick, language } = useI18n();
    const progress = useProgress();
    const hydrated = useHydrated();
    const shown = hydrated ? progress : { version: 1 as const, levels: {} };
    const summary = summarize(mathApp, shown, course);
    const unlocked = isCourseUnlocked(mathApp, shown, course);
    const examResult = shown.exams?.[course.id];
    const next = unlocked ? nextOpenLevel(mathApp, shown, course) : undefined;
    const complete = summary.done === summary.total;
    const panel = `course-panel-${course.id}`;
    const content = findCourseContent(course.id);
    const sections = content?.sections ?? [];
    const levels = mathApp.courseLevels(course);

    return (
        <div
            id={`course-${course.id}`}
            className={`bg-gm-night scroll-mt-24 overflow-hidden rounded-[1rem] border-2 transition-colors duration-150 ${
                isCurrent ? "border-gm-cyan-edge" : complete ? "border-gm-lime-edge" : "border-gm-line"
            }`}>
            <h4>
                <button
                    type="button"
                    aria-expanded={expanded}
                    aria-controls={panel}
                    onClick={onToggle}
                    className="hover:bg-gm-void/40 focus-visible:outline-gm-cyan grid w-full grid-cols-[1fr_auto] items-center gap-x-4 gap-y-2 px-4 py-3.5 text-start transition-colors duration-150 focus-visible:outline-3 focus-visible:-outline-offset-3 sm:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)_auto]">
                    <span className="min-w-0">
                        <span className="text-gm-ink flex items-center gap-2 text-lg font-semibold">
                            <span className="min-w-0">{pick(course.title)}</span>
                            {!unlocked && (
                                <Lock
                                    className="text-gm-ink-dim h-4 w-4 shrink-0"
                                    aria-label={t("courses.levelLocked")}
                                />
                            )}
                            {complete && <Check className="text-gm-lime h-5 w-5 shrink-0" aria-hidden="true" />}
                        </span>
                        <span className="text-gm-ink-dim block text-sm">{content ? pick(content.stage) : ""}</span>
                        <ProCourseNote freeLevels={mathApp.proFreeLevels(course.id)} className="mt-1.5" />
                        {!expanded && (
                            <span className="text-gm-ink-soft mt-1 block text-sm">
                                {sections
                                    .map(section => pick(section.title))
                                    .join(isRightToLeft(language) ? "، " : ", ")}
                            </span>
                        )}
                    </span>
                    <span className="col-span-2 row-start-2 flex items-center gap-3 sm:col-span-1 sm:row-start-auto">
                        <span
                            className="bg-gm-void border-gm-line h-2.5 flex-1 overflow-hidden rounded-full border"
                            role="progressbar"
                            aria-valuemin={0}
                            aria-valuemax={summary.total}
                            aria-valuenow={summary.done}
                            aria-label={t("courses.progress", { done: summary.done, total: summary.total })}>
                            <span
                                className={`block h-full rounded-full ${complete ? "bg-gm-lime" : "bg-gm-cyan"}`}
                                style={{ width: `${(summary.done / summary.total) * 100}%` }}
                            />
                        </span>
                        <span className="text-gm-ink-soft text-sm whitespace-nowrap tabular-nums">
                            {t("courses.progress", { done: summary.done, total: summary.total })}
                        </span>
                    </span>
                    <ChevronDown
                        className={`text-gm-ink-soft col-start-2 row-start-1 h-5 w-5 transition-transform duration-150 sm:col-start-3 ${expanded ? "rotate-180" : ""}`}
                        aria-hidden="true"
                    />
                </button>
            </h4>
            <div id={panel} hidden={!expanded} className="border-gm-line border-t-2 px-4 pt-3 pb-4">
                {!unlocked && <p className="text-gm-ink-dim mb-3 max-w-3xl text-sm">{t("courses.locked")}</p>}
                <div className="gap-x-8 lg:columns-2">
                    {sections.map(section => {
                        const own = levels.filter(({ level }) => section.levels.includes(level.id));
                        const done = own.filter(({ level }) => shown.levels[level.id]).length;
                        const heading = `section-${course.id}-${section.id}`;
                        return (
                            <section
                                key={section.id}
                                id={heading}
                                aria-labelledby={`${heading}-title`}
                                className="mb-5 min-w-0 break-inside-avoid">
                                <h5
                                    id={`${heading}-title`}
                                    className="border-gm-line flex items-baseline justify-between gap-3 border-b-2 pb-1.5">
                                    <span
                                        className={`text-sm font-bold ${done === own.length ? "text-gm-lime" : "text-gm-cyan"}`}>
                                        {pick(section.title)}
                                    </span>
                                    <span className="text-gm-ink-dim text-xs whitespace-nowrap tabular-nums">
                                        {t("courses.sectionProgress", { done, total: own.length })}
                                    </span>
                                </h5>
                                <ol>
                                    {own.map(({ level, index }) => (
                                        <LevelRow
                                            key={level.id}
                                            level={level}
                                            index={index}
                                            progress={shown}
                                            isNext={next?.level.id === level.id}
                                            started={summary.done > 0}
                                        />
                                    ))}
                                </ol>
                            </section>
                        );
                    })}
                </div>
                <div className="mt-3 flex flex-wrap items-center gap-3">
                    {next && (
                        <Link href={levelPath(next.level.id)} className="btn-arcade btn-arcade-lime py-2">
                            <Play className="h-4 w-4 shrink-0 fill-current" aria-hidden="true" />
                            {summary.done
                                ? t("courses.continueWith", { title: pick(next.level.title) })
                                : t("courses.startWith", { title: pick(next.level.title) })}
                        </Link>
                    )}
                    <Link
                        href={examPath(course.id)}
                        className="border-gm-line bg-gm-night text-gm-ink-soft hover:border-gm-gold-edge hover:text-gm-gold focus-visible:outline-gm-cyan inline-flex items-center gap-1.5 rounded-full border-2 px-3 py-1.5 text-sm font-semibold transition-colors duration-150 focus-visible:outline-3 focus-visible:outline-offset-2">
                        <Award className="h-4 w-4" aria-hidden="true" />
                        {examResult ? t("courses.examPassed", { percent: examResult.percent }) : t("courses.exam")}
                    </Link>
                </div>
            </div>
        </div>
    );
}

function LevelRow({
    level,
    index,
    progress,
    isNext,
    started,
}: {
    level: LevelConfig;
    index: number;
    progress: AppProgress;
    isNext: boolean;
    started: boolean;
}) {
    const { t, pick, count } = useI18n();
    const record = progress.levels[level.id];
    const levelOpen = isLevelUnlocked(mathApp, progress, level.id);
    const summaryText = findLevelContent(level.id)?.level.summary;
    const body = (
        <>
            <span
                className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full border-2 text-xs font-bold tabular-nums ${
                    record
                        ? "border-gm-lime-edge text-gm-lime"
                        : isNext
                          ? "border-gm-cyan bg-gm-cyan text-gm-void"
                          : "border-gm-line text-gm-ink-dim"
                }`}>
                {record ? <Check className="h-4 w-4" aria-hidden="true" /> : count(index + 1)}
            </span>
            <span className="min-w-0 flex-1">
                <span className={`block font-semibold ${levelOpen ? "text-gm-ink" : "text-gm-ink-soft"}`}>
                    {pick(level.title)}
                </span>
                {summaryText && (
                    <span className="text-gm-ink-dim block text-xs">
                        <RichText text={pick(summaryText)} />
                    </span>
                )}
            </span>
            {record ? (
                <StarRow stars={record.stars} size="h-3.5 w-3.5" label={t("level.stars", { n: record.stars })} />
            ) : isNext ? (
                <span className="text-gm-cyan inline-flex items-center gap-1 text-sm font-bold whitespace-nowrap">
                    <Play className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
                    {started ? t("courses.next") : t("courses.start")}
                </span>
            ) : levelOpen ? null : (
                <Lock className="text-gm-ink-dim h-4 w-4" aria-label={t("courses.levelLocked")} />
            )}
        </>
    );
    const row = "border-gm-line/60 flex items-center gap-3 border-b px-1 py-2.5";
    return (
        <li className="min-w-0">
            {levelOpen ? (
                <Link
                    href={levelPath(level.id)}
                    className={`${row} hover:bg-gm-void/50 focus-visible:outline-gm-cyan rounded-md transition-colors duration-150 focus-visible:outline-3 focus-visible:outline-offset-1`}>
                    {body}
                </Link>
            ) : (
                <div className={`${row} opacity-70`}>{body}</div>
            )}
        </li>
    );
}
