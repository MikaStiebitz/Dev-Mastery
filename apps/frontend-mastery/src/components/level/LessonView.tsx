"use client";

import { newlyEarned } from "@mastery/app/achievements";
import { Names } from "@mastery/app/Names";
import { starsFor } from "@mastery/app/progress";
import { useAppProgress } from "@mastery/app/store";
import { ArrowRight, BookOpen, CheckCircle2, Eye, Lightbulb, Play, RotateCcw, Trophy } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";

import { frontendApp } from "~/app.config";
import { Workspace, type Tab } from "~/components/editor/Workspace";
import type { PreviewHandle } from "~/components/editor/Preview";
import { RichText } from "~/components/RichText";
import { StarRow } from "~/components/StarRow";
import { useI18n } from "~/contexts/LanguageContext";
import { DEFAULT_PREVIEW_WIDTH, type LevelContent, type CourseContent } from "~/content/types";
import { nextEntry } from "~/content";
import { guideForLevel } from "~/content/guides";
import { useDraft } from "~/lib/drafts";
import { gradeTasks, type TaskResult } from "~/lib/grade";
import { guidePath } from "~/lib/guides";
import { levelPath } from "~/lib/levels";
import { progressStore } from "~/lib/progress";
import { revealFirst } from "~/lib/reveal";

import { PageLayout } from "../layout/PageLayout";
import { CheckSummary } from "./CheckSummary";
import { LessonBlocks } from "./LessonBlocks";
import { LevelGate } from "./LevelGate";
import { LevelCrumbs } from "./LevelNav";
import { TaskList } from "./TaskList";

/** After this many failed checks the solution can be shown (and the level then earns one star). */
const SOLUTION_AFTER = 2;

/** What a level's code starts as: the starter, or the solution merged over it. */
export function withSolution(level: LevelContent) {
    return { html: level.solution.html ?? level.starter.html, css: level.solution.css ?? level.starter.css };
}

export function LessonView({ course, level, number }: { course: CourseContent; level: LevelContent; number: number }) {
    const { t, pick, language } = useI18n();
    const progress = useAppProgress(progressStore);
    const engine = level.engine ?? course.engine;
    const editable: readonly Tab[] = level.editable ?? (engine === "tailwind" ? ["html"] : ["css"]);
    const width = level.previewWidth ?? DEFAULT_PREVIEW_WIDTH;
    const { files, setFiles, reset } = useDraft(level.id, level.starter);
    const preview = useRef<PreviewHandle>(null);

    const [results, setResults] = useState<Record<string, TaskResult>>({});
    const [mistakes, setMistakes] = useState(0);
    const [hints, setHints] = useState(0);
    const [solutionShown, setSolutionShown] = useState(false);
    const [checking, setChecking] = useState(false);
    const [solved, setSolved] = useState<{ stars: number; achievements: readonly string[] } | null>(null);
    /** Counts the checks, so the answer to each one can be scrolled into view. */
    const [checks, setChecks] = useState(0);
    const page = useRef<HTMLDivElement>(null);

    useEffect(() => {
        if (checks === 0) return;
        const find = (selector: string) => page.current?.querySelector(selector);
        revealFirst(find("[data-solved]"), find("[data-check-summary]"), find('[data-task="open"]'));
    }, [checks]);

    useEffect(() => {
        if (hints === 0) return;
        const shown = page.current?.querySelectorAll("[data-hint]") ?? [];
        // The newest hint, in whichever of the two lists this screen shows.
        revealFirst(...[...shown].filter(hint => hint.matches(":last-child")));
    }, [hints]);

    const record = progress.levels[level.id];
    const next = nextEntry(level.id);
    const nextId = next ? (next.type === "lesson" ? next.level.id : next.battle.id) : undefined;
    const previousIndex = course.levels.findIndex(candidate => candidate.id === level.id) - 1;
    const previous = previousIndex >= 0 ? course.levels[previousIndex] : undefined;
    const title = pick(level.title);
    const guide = guideForLevel(level.id);

    const check = async () => {
        if (checking) return;
        setChecking(true);
        try {
            const frame = await preview.current?.ready();
            if (!frame) return;
            const graded = gradeTasks(frame, level.tasks, { width });
            setResults(Object.fromEntries(graded.map(result => [result.id, result])));
            if (graded.every(result => result.passed)) {
                const stars = solutionShown ? 1 : starsFor(mistakes + Math.floor(hints / 2));
                const before = progressStore.read();
                const after = progressStore.complete(level.id, stars);
                setSolved({
                    stars: after.levels[level.id]?.stars ?? stars,
                    achievements: newlyEarned(frontendApp, before, after),
                });
            } else {
                setSolved(null);
                setMistakes(count => count + 1);
            }
            setChecks(count => count + 1);
        } finally {
            setChecking(false);
        }
    };

    const restart = () => {
        reset();
        setResults({});
        setSolved(null);
    };

    const showSolution = () => {
        setSolutionShown(true);
        setSolved(null);
        setFiles(withSolution(level));
    };

    const shownHints = level.hints.slice(0, hints);

    return (
        <PageLayout>
            <div ref={page} className="container mx-auto grid gap-5 px-4 py-6">
                <LevelCrumbs
                    course={pick(course.title)}
                    number={number}
                    total={course.levels.length}
                    nextTitle={next ? pick(next.type === "lesson" ? next.level.title : next.battle.title) : ""}
                    previousId={previous?.id}
                    nextId={nextId}
                />
                <LevelGate levelId={level.id}>
                    <div className="grid gap-6 lg:grid-cols-[minmax(0,0.85fr)_minmax(0,1.15fr)] lg:items-start">
                        <div className="grid min-w-0 gap-5">
                            <header>
                                <h1 className="font-display text-gm-ink text-3xl leading-tight sm:text-4xl">
                                    <Names text={title} language={language} />
                                </h1>
                                <p className="text-gm-cyan mt-2 text-sm font-semibold">
                                    <RichText text={pick(level.goal)} />
                                </p>
                                {guide && (
                                    <p lang="en" dir="ltr" className="mt-2 text-sm">
                                        <Link
                                            href={guidePath(guide.slug)}
                                            className="text-gm-ink-soft hover:text-gm-lime focus-visible:outline-gm-cyan inline-flex items-center gap-2 rounded-lg font-semibold underline-offset-4 hover:underline focus-visible:outline-3 focus-visible:outline-offset-2">
                                            <BookOpen className="h-4 w-4 shrink-0" aria-hidden="true" />
                                            Guide: {guide.title}
                                        </Link>
                                    </p>
                                )}
                                {record && (
                                    <p className="text-gm-ink-dim mt-2 flex items-center gap-2 text-xs font-semibold">
                                        <StarRow stars={record.stars} />
                                        {t("level.best", { stars: record.stars })}
                                    </p>
                                )}
                            </header>

                            <LessonBlocks blocks={level.lesson} language={language} />

                            <section aria-labelledby="tasks-title" className="grid gap-3">
                                <h2 id="tasks-title" className="font-display text-gm-ink text-xl">
                                    {t("level.tasks")}
                                </h2>
                                <TaskList tasks={level.tasks} results={results} />
                            </section>

                            {/* Next to the editor on wide screens; a phone shows them under the buttons. */}
                            <HintList
                                hints={shownHints.map(pick)}
                                label={t("level.hints")}
                                className="hidden lg:grid"
                            />
                        </div>

                        <div className="grid min-w-0 gap-4 lg:sticky lg:top-20">
                            <Workspace
                                engine={engine}
                                files={files}
                                onFiles={setFiles}
                                editable={editable}
                                previewWidth={width}
                                responsive={level.responsive}
                                previewRef={preview}
                                onSubmit={() => void check()}
                            />

                            <div className="flex flex-wrap items-center gap-2">
                                <button
                                    type="button"
                                    onClick={() => void check()}
                                    disabled={checking}
                                    className="btn-arcade btn-arcade-lime">
                                    <Play className="h-4 w-4" aria-hidden="true" />
                                    {t("level.check")}
                                </button>
                                <button
                                    type="button"
                                    onClick={() => setHints(count => Math.min(level.hints.length, count + 1))}
                                    disabled={hints >= level.hints.length}
                                    className="btn-arcade btn-arcade-sm btn-arcade-night">
                                    <Lightbulb className="h-4 w-4" aria-hidden="true" />
                                    {t("level.hint", { shown: hints, total: level.hints.length })}
                                </button>
                                {mistakes >= SOLUTION_AFTER && !solutionShown && (
                                    <button
                                        type="button"
                                        onClick={showSolution}
                                        className="btn-arcade btn-arcade-sm btn-arcade-night">
                                        <Eye className="h-4 w-4" aria-hidden="true" />
                                        {t("level.solution")}
                                    </button>
                                )}
                                <button
                                    type="button"
                                    onClick={restart}
                                    className="btn-arcade btn-arcade-sm btn-arcade-night ms-auto">
                                    <RotateCcw className="h-4 w-4" aria-hidden="true" />
                                    {t("level.reset")}
                                </button>
                            </div>
                            {solutionShown && (
                                <p className="text-gm-gold text-xs font-semibold">{t("level.solutionNote")}</p>
                            )}
                            <HintList
                                hints={shownHints.map(pick)}
                                label={t("level.hints")}
                                className="grid lg:hidden"
                            />
                            {!solved && <CheckSummary tasks={level.tasks} results={results} />}

                            {solved && (
                                <section
                                    role="status"
                                    aria-live="polite"
                                    data-solved
                                    className="border-gm-lime-edge bg-gm-night grid scroll-mb-4 gap-3 rounded-[1rem] border-2 p-4">
                                    <div className="flex flex-wrap items-center gap-3">
                                        <CheckCircle2 className="text-gm-lime h-6 w-6" aria-hidden="true" />
                                        <p className="font-display text-gm-ink text-xl">{t("level.solved")}</p>
                                        <StarRow stars={solved.stars} size="h-5 w-5" />
                                        <span className="sr-only">{t("level.stars", { stars: solved.stars })}</span>
                                    </div>
                                    {solved.achievements.map(id => {
                                        const achievement = frontendApp.achievements?.find(item => item.id === id);
                                        return achievement ? (
                                            <p
                                                key={id}
                                                className="text-gm-gold flex items-center gap-2 text-sm font-semibold">
                                                <Trophy className="h-4 w-4" aria-hidden="true" />
                                                {t("level.achievement", { title: pick(achievement.title) })}
                                            </p>
                                        ) : null;
                                    })}
                                    <div className="flex flex-wrap gap-2">
                                        {nextId ? (
                                            <Link href={levelPath(nextId)} className="btn-arcade btn-arcade-lime">
                                                {t("level.nextLevel")}
                                                <ArrowRight className="h-4 w-4 rtl:rotate-180" aria-hidden="true" />
                                            </Link>
                                        ) : (
                                            <Link href={`/exam/${course.id}/`} className="btn-arcade btn-arcade-lime">
                                                {t("level.toExam")}
                                                <ArrowRight className="h-4 w-4 rtl:rotate-180" aria-hidden="true" />
                                            </Link>
                                        )}
                                        <Link href="/#courses" className="btn-arcade btn-arcade-night">
                                            {t("level.allCourses")}
                                        </Link>
                                    </div>
                                </section>
                            )}
                        </div>
                    </div>
                </LevelGate>
            </div>
        </PageLayout>
    );
}

/** The hints shown so far, the newest last. */
function HintList({ hints, label, className }: { hints: readonly string[]; label: string; className: string }) {
    if (hints.length === 0) return null;
    return (
        <ol className={`gap-2 ${className}`} aria-label={label}>
            {hints.map((hint, index) => (
                <li
                    key={index}
                    data-hint
                    className="border-gm-cyan-edge bg-gm-night text-gm-ink-soft flex scroll-mt-24 scroll-mb-4 gap-2 rounded-[0.7rem] border-2 p-3 text-sm leading-relaxed">
                    <Lightbulb className="text-gm-cyan mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>
                        <RichText text={hint} />
                    </span>
                </li>
            ))}
        </ol>
    );
}
