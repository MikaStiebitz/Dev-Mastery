"use client";

import { isLevelUnlocked, newlyEarned, starsFor } from "@mastery/app";
import { ArrowRight, BookOpen, Home, Lock, RotateCcw, Trophy } from "lucide-react";
import Link from "next/link";
import { useRef, useState } from "react";

import { mathApp } from "~/app.config";
import { CalculatorDock } from "~/components/math/Calculator";
import { ExploreView, FigureView } from "~/components/math/FigureView";
import { Tex } from "~/components/math/Tex";
import { RichText } from "~/components/RichText";
import { StarRow } from "~/components/StarRow";
import { TaskCard } from "~/components/tasks/TaskCard";
import { useI18n } from "~/contexts/LanguageContext";
import { calculatorAllowed, findLevelContent, levelPath } from "~/content/courses";
import type { LessonBlock, Task } from "~/content/types";
import { progressStore, useHydrated, useProgress } from "~/lib/progress";
import { freshSeed, resolveTasks } from "~/lib/tasks";

export function Lesson({ blocks }: { blocks: readonly LessonBlock[] }) {
    const { pick } = useI18n();
    return (
        <div className="flex flex-col gap-5">
            {blocks.map((block, index) => {
                switch (block.type) {
                    case "text":
                        return (
                            <p key={index} className="text-gm-ink-soft text-[1.05rem] leading-relaxed">
                                <RichText text={pick(block.text)} />
                            </p>
                        );
                    case "math":
                        return (
                            <figure
                                key={index}
                                className="bg-gm-night/70 border-gm-line flex flex-col gap-1 overflow-x-auto rounded-[0.85rem] border-2 px-4 py-3">
                                {(typeof block.tex === "string" ? [block.tex] : block.tex).map((line, lineIndex) => (
                                    <Tex key={lineIndex} tex={line} display className="text-gm-ink" />
                                ))}
                                {block.caption && (
                                    <figcaption className="text-gm-ink-dim text-center text-sm">
                                        <RichText text={pick(block.caption)} />
                                    </figcaption>
                                )}
                            </figure>
                        );
                    case "note":
                        return (
                            <p
                                key={index}
                                className={`rounded-[0.85rem] border-2 p-3 text-sm leading-relaxed ${
                                    block.tone === "warn"
                                        ? "border-gm-coral-edge bg-gm-coral/10"
                                        : "border-gm-gold-edge bg-gm-gold/10"
                                } text-gm-ink-soft`}>
                                <RichText text={pick(block.text)} />
                            </p>
                        );
                    case "example":
                        return (
                            <section
                                key={index}
                                className="border-gm-grape-edge bg-gm-night/60 rounded-[0.85rem] border-2 p-4">
                                <h3 className="text-gm-grape-hi mb-2 text-sm font-bold">
                                    <RichText text={pick(block.title)} />
                                </h3>
                                <ol className="text-gm-ink-soft flex list-decimal flex-col gap-1.5 ps-5 text-sm leading-relaxed">
                                    {block.steps.map((step, stepIndex) => (
                                        <li key={stepIndex}>
                                            <RichText text={pick(step)} />
                                        </li>
                                    ))}
                                </ol>
                            </section>
                        );
                    case "figure":
                        return (
                            <FigureView
                                key={index}
                                figure={block.figure}
                                caption={block.caption ? pick(block.caption) : undefined}
                            />
                        );
                    case "explore":
                        return <ExploreView key={index} block={block} />;
                    case "table":
                        return (
                            <figure key={index} className="overflow-x-auto">
                                <table className="border-gm-line mx-auto border-collapse border-2 text-sm">
                                    <thead>
                                        <tr>
                                            {block.head.map((cell, cellIndex) => (
                                                <th
                                                    key={cellIndex}
                                                    className="bg-gm-deep text-gm-ink border-gm-line border px-3 py-1.5 font-semibold">
                                                    <RichText text={pick(cell)} />
                                                </th>
                                            ))}
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {block.rows.map((row, rowIndex) => (
                                            <tr key={rowIndex}>
                                                {row.map((cell, cellIndex) => (
                                                    <td
                                                        key={cellIndex}
                                                        className="text-gm-ink-soft border-gm-line border px-3 py-1.5 text-center">
                                                        <RichText text={pick(cell)} />
                                                    </td>
                                                ))}
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                                {block.caption && (
                                    <figcaption className="text-gm-ink-dim mt-1 text-center text-sm">
                                        <RichText text={pick(block.caption)} />
                                    </figcaption>
                                )}
                            </figure>
                        );
                }
            })}
        </div>
    );
}

type Stage = "lesson" | "tasks" | "done";

/** One level: its lesson, then its tasks one by one (fresh numbers each run), then the result. */
export function LevelView({ levelId }: { levelId: string }) {
    const { t, pick } = useI18n();
    const progress = useProgress();
    const hydrated = useHydrated();
    const entry = findLevelContent(levelId);
    const resolved = mathApp.findLevel(levelId);
    const [stage, setStage] = useState<Stage>("lesson");
    const [tasks, setTasks] = useState<Task[]>([]);
    const [run, setRun] = useState(0);
    const [taskIndex, setTaskIndex] = useState(0);
    const [override, setOverride] = useState(false);
    const totals = useRef({ mistakes: 0, hinted: false, startedAt: Date.now() });
    const [result, setResult] = useState<{ stars: 1 | 2 | 3; earned: readonly string[] } | null>(null);

    if (!entry || !resolved) return null;
    const { level, course } = entry;
    const locked = hydrated && !override && !isLevelUnlocked(mathApp, progress, levelId);
    const done = progress.levels[levelId];
    const next = mathApp.levels[mathApp.levels.findIndex(candidate => candidate.level.id === levelId) + 1];
    const calculator = calculatorAllowed(course, level);

    if (locked) {
        return (
            <div className="gm-panel mx-auto flex max-w-xl flex-col items-center gap-4 rounded-[1rem] p-8 text-center">
                <Lock className="text-gm-gold h-8 w-8" aria-hidden="true" />
                <h1 className="font-display text-gm-ink text-xl">{t("level.locked.title")}</h1>
                <p className="text-gm-ink-soft text-sm">
                    {t("level.locked.body", {
                        previous: resolved.previous ? pick(resolved.previous.title) : pick(course.title),
                    })}
                </p>
                <div className="flex flex-wrap justify-center gap-3">
                    {resolved.previous && (
                        <Link href={levelPath(resolved.previous.id)} className="btn-arcade btn-arcade-lime">
                            {t("level.locked.previous")}
                        </Link>
                    )}
                    <button type="button" className="btn-arcade btn-arcade-night" onClick={() => setOverride(true)}>
                        {t("level.locked.open")}
                    </button>
                </div>
            </div>
        );
    }

    const start = () => {
        if (tasks.length === 0 || stage === "done") {
            setTasks(resolveTasks(level.tasks, freshSeed(), level.id));
            setTaskIndex(0);
            totals.current = { mistakes: 0, hinted: false, startedAt: Date.now() };
            setRun(value => value + 1);
        }
        setStage("tasks");
    };

    const finish = () => {
        const before = progressStore.read();
        const stars = starsFor(totals.current.mistakes);
        const after = progressStore.complete(levelId, stars, {
            wrong: totals.current.mistakes,
            hinted: totals.current.hinted,
            seconds: Math.max(1, Math.round((Date.now() - totals.current.startedAt) / 1000)),
        });
        setResult({ stars, earned: newlyEarned(mathApp, before, after) });
        setStage("done");
    };

    return (
        <article className="mx-auto flex max-w-3xl flex-col gap-6">
            <header className="flex flex-col gap-2">
                <p className="text-gm-ink-dim flex flex-wrap items-center gap-2 text-xs font-bold tracking-wide uppercase">
                    <Link href="/#courses" className="hover:text-gm-cyan focus-visible:outline-gm-cyan rounded">
                        {pick(course.title)}
                    </Link>
                    <span aria-hidden="true">·</span>
                    <span>{t("level.of", { n: entry.index + 1, total: course.levels.length })}</span>
                    {done && (
                        <StarRow stars={done.stars} size="h-3.5 w-3.5" label={t("level.stars", { n: done.stars })} />
                    )}
                </p>
                <h1 className="font-display text-gm-ink text-2xl sm:text-3xl">{pick(level.title)}</h1>
                <p className="text-gm-ink-soft">
                    <RichText text={pick(level.summary)} />
                </p>
                <div className="mt-1 flex flex-wrap items-center gap-3">
                    {calculator ? (
                        <CalculatorDock />
                    ) : (
                        <span className="text-gm-ink-dim text-xs">{t("level.noCalculator")}</span>
                    )}
                </div>
            </header>

            {stage === "lesson" && (
                <>
                    <Lesson blocks={level.lesson} />
                    <div>
                        <button type="button" className="btn-arcade btn-arcade-lime" onClick={start}>
                            {tasks.length > 0
                                ? t("level.backToTasks")
                                : t("level.startTasks", { n: level.tasks.length })}
                            <ArrowRight className="h-4 w-4" aria-hidden="true" />
                        </button>
                    </div>
                </>
            )}

            {stage === "tasks" && tasks.length > 0 && (
                <>
                    <div
                        role="progressbar"
                        aria-valuemin={0}
                        aria-valuemax={tasks.length}
                        aria-valuenow={taskIndex}
                        aria-label={t("level.progress")}
                        className="bg-gm-night h-2 overflow-hidden rounded-full">
                        <div
                            className="bg-gm-lime h-full transition-[width] duration-300 motion-reduce:transition-none"
                            style={{ width: `${(taskIndex / tasks.length) * 100}%` }}
                        />
                    </div>
                    <TaskCard
                        key={`${run}-${tasks[taskIndex]!.id}`}
                        task={tasks[taskIndex]!}
                        number={taskIndex + 1}
                        count={tasks.length}
                        last={taskIndex === tasks.length - 1}
                        onDone={({ mistakes, hinted }) => {
                            totals.current.mistakes += mistakes;
                            totals.current.hinted ||= hinted;
                            if (taskIndex === tasks.length - 1) finish();
                            else setTaskIndex(taskIndex + 1);
                        }}
                    />
                    <button
                        type="button"
                        onClick={() => setStage("lesson")}
                        className="text-gm-ink-dim hover:text-gm-ink focus-visible:outline-gm-cyan inline-flex items-center gap-2 self-start rounded text-sm font-semibold focus-visible:outline-2 focus-visible:outline-offset-2">
                        <BookOpen className="h-4 w-4" aria-hidden="true" />
                        {t("level.backToLesson")}
                    </button>
                </>
            )}

            {stage === "done" && result && (
                <section
                    className="gm-panel flex flex-col items-center gap-4 rounded-[1rem] p-8 text-center"
                    aria-live="polite">
                    <h2 className="font-display text-gm-lime text-2xl">{t("level.done.title")}</h2>
                    <StarRow stars={result.stars} size="h-9 w-9" label={t("level.stars", { n: result.stars })} />
                    <p className="text-gm-ink-soft text-sm">
                        {result.stars === 3
                            ? t("level.done.perfect")
                            : t("level.done.mistakes", { n: totals.current.mistakes })}
                    </p>
                    {result.earned.length > 0 && (
                        <ul className="flex flex-col gap-2">
                            {result.earned.map(id => {
                                const achievement = mathApp.achievements?.find(candidate => candidate.id === id);
                                if (!achievement) return null;
                                return (
                                    <li
                                        key={id}
                                        className="border-gm-gold-edge bg-gm-gold/10 text-gm-gold flex items-center gap-2 rounded-full border-2 px-4 py-1.5 text-sm font-bold">
                                        <Trophy className="h-4 w-4" aria-hidden="true" />
                                        {t("level.done.achievement", { title: pick(achievement.title) })}
                                    </li>
                                );
                            })}
                        </ul>
                    )}
                    <div className="mt-2 flex flex-wrap justify-center gap-3">
                        {next ? (
                            <Link href={levelPath(next.level.id)} className="btn-arcade btn-arcade-lime">
                                {t("level.done.next", { title: pick(next.level.title) })}
                                <ArrowRight className="h-4 w-4" aria-hidden="true" />
                            </Link>
                        ) : (
                            <Link href="/achievements/" className="btn-arcade btn-arcade-lime">
                                <Trophy className="h-4 w-4" aria-hidden="true" />
                                {t("level.done.all")}
                            </Link>
                        )}
                        <button type="button" className="btn-arcade btn-arcade-night" onClick={start}>
                            <RotateCcw className="h-4 w-4" aria-hidden="true" />
                            {t("level.done.again")}
                        </button>
                        <Link href="/#courses" className="btn-arcade btn-arcade-night">
                            <Home className="h-4 w-4" aria-hidden="true" />
                            {t("level.done.courses")}
                        </Link>
                    </div>
                </section>
            )}
        </article>
    );
}
