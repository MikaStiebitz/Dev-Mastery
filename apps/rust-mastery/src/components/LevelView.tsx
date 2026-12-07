"use client";

import { isLevelUnlocked, newlyEarned, starsFor } from "@mastery/app";
import { ArrowRight, BookOpen, Home, Lock, Trophy } from "lucide-react";
import Link from "next/link";
import { useRef, useState } from "react";

import { rustApp } from "~/app.config";
import { CodeBlock } from "~/components/code/CodeBlock";
import { Diagnostic } from "~/components/code/Diagnostic";
import { StarRow } from "~/components/StarRow";
import { RichText } from "~/components/RichText";
import { TaskCard } from "~/components/tasks/TaskCard";
import { useI18n } from "~/contexts/LanguageContext";
import { findLevelContent, levelPath } from "~/content/courses";
import type { LessonBlock } from "~/content/types";
import { progressStore, useHydrated, useProgress } from "~/lib/progress";

function Lesson({ blocks }: { blocks: readonly LessonBlock[] }) {
    const { pick } = useI18n();
    return (
        <div className="flex flex-col gap-4">
            {blocks.map((block, index) => {
                switch (block.type) {
                    case "text":
                        return (
                            <p key={index} className="text-gm-ink-soft leading-relaxed">
                                <RichText text={pick(block.text)} />
                            </p>
                        );
                    case "code":
                        return (
                            <CodeBlock
                                key={index}
                                code={block.code}
                                playground={block.play}
                                output={block.output}
                                caption={block.caption ? pick(block.caption) : undefined}
                            />
                        );
                    case "note":
                        return (
                            <p
                                key={index}
                                className={`rounded-[0.85rem] border-2 p-3 text-sm ${
                                    block.tone === "warn"
                                        ? "border-gm-coral-edge bg-gm-coral/10"
                                        : "border-gm-gold-edge bg-gm-gold/10"
                                } text-gm-ink-soft`}>
                                <RichText text={pick(block.text)} />
                            </p>
                        );
                    case "error":
                        return <Diagnostic key={index} message={block.message} />;
                }
            })}
        </div>
    );
}

type Stage = "lesson" | "tasks" | "done";

/** One level: its lesson, then its tasks one by one, then the result and the way on. */
export function LevelView({ levelId }: { levelId: string }) {
    const { t, pick } = useI18n();
    const progress = useProgress();
    const hydrated = useHydrated();
    const entry = findLevelContent(levelId);
    const resolved = rustApp.findLevel(levelId);
    const [stage, setStage] = useState<Stage>("lesson");
    const [taskIndex, setTaskIndex] = useState(0);
    const [override, setOverride] = useState(false);
    const totals = useRef({ mistakes: 0, hinted: false, startedAt: Date.now() });
    const [result, setResult] = useState<{ stars: 1 | 2 | 3; earned: readonly string[] } | null>(null);

    if (!entry || !resolved) return null;
    const { level, course } = entry;
    const locked = hydrated && !override && !isLevelUnlocked(rustApp, progress, levelId);
    const done = progress.levels[levelId];
    const next = rustApp.levels[rustApp.levels.findIndex(candidate => candidate.level.id === levelId) + 1];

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

    const finish = () => {
        const before = progressStore.read();
        const stars = starsFor(totals.current.mistakes);
        const after = progressStore.complete(levelId, stars, {
            wrong: totals.current.mistakes,
            hinted: totals.current.hinted,
            seconds: Math.max(1, Math.round((Date.now() - totals.current.startedAt) / 1000)),
        });
        // The shown result is this run's, even when the saved record already had more stars.
        setResult({ stars, earned: newlyEarned(rustApp, before, after) });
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
            </header>

            {stage === "lesson" && (
                <>
                    <Lesson blocks={level.lesson} />
                    <div>
                        <button type="button" className="btn-arcade btn-arcade-lime" onClick={() => setStage("tasks")}>
                            {t("level.startTasks", { n: level.tasks.length })}
                            <ArrowRight className="h-4 w-4" aria-hidden="true" />
                        </button>
                    </div>
                </>
            )}

            {stage === "tasks" && (
                <>
                    <div
                        role="progressbar"
                        aria-valuemin={0}
                        aria-valuemax={level.tasks.length}
                        aria-valuenow={taskIndex}
                        aria-label={t("level.progress")}
                        className="bg-gm-night h-2 overflow-hidden rounded-full">
                        <div
                            className="bg-gm-lime h-full transition-[width] duration-300 motion-reduce:transition-none"
                            style={{ width: `${(taskIndex / level.tasks.length) * 100}%` }}
                        />
                    </div>
                    <TaskCard
                        key={level.tasks[taskIndex]!.id}
                        task={level.tasks[taskIndex]!}
                        number={taskIndex + 1}
                        count={level.tasks.length}
                        last={taskIndex === level.tasks.length - 1}
                        onDone={({ mistakes, hinted }) => {
                            totals.current.mistakes += mistakes;
                            totals.current.hinted ||= hinted;
                            if (taskIndex === level.tasks.length - 1) finish();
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
                                const achievement = rustApp.achievements?.find(candidate => candidate.id === id);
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
