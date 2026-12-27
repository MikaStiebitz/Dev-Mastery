"use client";

import { isLevelUnlocked, newlyEarned, starsFor } from "@mastery/app";
import { GuideLevelLink } from "@mastery/app/GuideLevelLink";
import { ArrowRight, BookOpen, Check, Home, Lock, Trophy } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";

import { rustApp } from "~/app.config";
import { CodeBlock } from "~/components/code/CodeBlock";
import { Diagnostic } from "~/components/code/Diagnostic";
import { StarRow } from "~/components/StarRow";
import { RichText } from "~/components/RichText";
import { TaskCard } from "~/components/tasks/TaskCard";
import { useI18n } from "~/contexts/LanguageContext";
import { findLevelContent, levelPath } from "~/content/courses";
import { guideForLevel } from "~/content/guides";
import { programText } from "~/content/program";
import type { LessonBlock } from "~/content/types";
import { gradeTask, type Answer } from "~/lib/check";
import { guidePath } from "~/lib/guides";
import { progressStore, useHydrated, useProgress } from "~/lib/progress";

function Lesson({ blocks }: { blocks: readonly LessonBlock[] }) {
    const { pick, language } = useI18n();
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
                                code={programText(block.code, language)}
                                playground={block.play}
                                output={block.output}
                                caption={block.caption && <RichText text={pick(block.caption)} />}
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
                        return (
                            <Diagnostic
                                key={index}
                                message={block.message}
                                caption={block.caption && <RichText text={pick(block.caption)} />}
                            />
                        );
                }
            })}
        </div>
    );
}

type Stage = "lesson" | "tasks" | "done";

/** A level in progress, kept for this tab so a reload does not send the learner back to the lesson. */
const RUN_KEY = "rust-mastery-level-run";

interface SavedRun {
    level: string;
    taskIndex: number;
    mistakes: number;
    hinted: boolean;
    startedAt: number;
    /** The solved answers so far by task id, so earlier tasks can be looked at again after a reload. */
    answers?: Record<string, Answer>;
}

function readRun(levelId: string, taskCount: number): SavedRun | null {
    try {
        const saved = JSON.parse(sessionStorage.getItem(RUN_KEY) ?? "null") as Partial<SavedRun> | null;
        if (!saved || saved.level !== levelId) return null;
        const { taskIndex, mistakes, startedAt } = saved;
        if (!Number.isInteger(taskIndex) || taskIndex! < 0 || taskIndex! >= taskCount) return null;
        if (!Number.isInteger(mistakes) || mistakes! < 0 || typeof startedAt !== "number") return null;
        return {
            level: levelId,
            taskIndex: taskIndex!,
            mistakes: mistakes!,
            hinted: saved.hinted === true,
            startedAt,
            answers: saved.answers && typeof saved.answers === "object" ? saved.answers : {},
        };
    } catch {
        return null;
    }
}

function writeRun(run: SavedRun | null) {
    try {
        if (run) sessionStorage.setItem(RUN_KEY, JSON.stringify(run));
        else sessionStorage.removeItem(RUN_KEY);
    } catch {
        // Storage can be off (private mode); the level still works, only a reload starts it over.
    }
}

/** One level: its lesson, then its tasks one by one, then the result and the way on. */
export function LevelView({ levelId }: { levelId: string }) {
    const { t, plural, pick, language } = useI18n();
    const progress = useProgress();
    const hydrated = useHydrated();
    const entry = findLevelContent(levelId);
    const resolved = rustApp.findLevel(levelId);
    const [stage, setStage] = useState<Stage>("lesson");
    const [taskIndex, setTaskIndex] = useState(0);
    /** The tasks were opened: from then on the current task stays alive while the lesson is read again. */
    const [started, setStarted] = useState(false);
    const [override, setOverride] = useState(false);
    const totals = useRef({ mistakes: 0, hinted: false, startedAt: Date.now() });
    /** Solved answers by task id. Looking at an earlier task shows its answer again, read-only. */
    const answers = useRef<Record<string, Answer>>({});
    /** The earlier task being looked at, or null while the learner is on the task they are working on. */
    const [viewing, setViewing] = useState<number | null>(null);
    const [result, setResult] = useState<{ stars: 1 | 2 | 3; earned: readonly string[] } | null>(null);
    /** True once the learner pressed something here: only then may a new part take the keyboard focus. */
    const moved = useRef(false);
    const lessonHeading = useRef<HTMLHeadingElement>(null);
    const doneHeading = useRef<HTMLHeadingElement>(null);
    const taskCount = entry?.level.tasks.length ?? 0;

    // After a reload: back to the task the learner was on, with the mistakes made so far.
    useEffect(() => {
        const saved = readRun(levelId, taskCount);
        if (!saved) return;
        totals.current = { mistakes: saved.mistakes, hinted: saved.hinted, startedAt: saved.startedAt };
        // Keep only answers that still grade as right, so a stale entry can never break the card.
        const kept: Record<string, Answer> = {};
        for (const task of entry?.level.tasks ?? []) {
            const answer = saved.answers?.[task.id];
            if (!answer) continue;
            try {
                if (gradeTask(task, answer).correct) kept[task.id] = answer;
            } catch {
                // A malformed entry is dropped; that task is then simply not offered for review.
            }
        }
        answers.current = kept;
        setTaskIndex(saved.taskIndex);
        setStarted(true);
        setOverride(true);
        setStage("tasks");
    }, [levelId, taskCount]);

    useEffect(() => {
        if (!moved.current) return;
        if (stage === "lesson") lessonHeading.current?.focus();
        if (stage === "done") doneHeading.current?.focus();
    }, [stage]);

    // Going back or forward between tasks: the heading of the task now shown takes the focus.
    useEffect(() => {
        if (!moved.current || stage !== "tasks") return;
        const task = entry?.level.tasks[viewing ?? taskIndex];
        if (!task) return;
        document.getElementById(viewing === null ? `task-${task.id}` : `task-${task.id}-review`)?.focus();
        // Only when the viewed task changes; the lesson / done stages manage their own focus above.
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [viewing]);

    if (!entry || !resolved) return null;
    const { level, course } = entry;
    // A level that a guide ends in is always open: its reader comes from a search result with nothing solved.
    const locked = hydrated && !override && !guideForLevel(levelId) && !isLevelUnlocked(rustApp, progress, levelId);
    const done = progress.levels[levelId];
    const next = rustApp.levels[rustApp.levels.findIndex(candidate => candidate.level.id === levelId) + 1];

    if (locked) {
        // The first level of a course waits for the course before it.
        const before = resolved.previous ?? rustApp.requiredCourse(resolved.course) ?? resolved.course;
        return (
            <div className="gm-panel mx-auto flex max-w-xl flex-col items-center gap-4 rounded-[1rem] p-8 text-center">
                <Lock className="text-gm-gold h-8 w-8" aria-hidden="true" />
                <h1 className="font-display text-gm-ink text-xl">{t("level.locked.title")}</h1>
                <p className="text-gm-ink-soft text-sm">{t("level.locked.body", { previous: pick(before.title) })}</p>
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

    const saveRun = (index: number) =>
        writeRun({ level: levelId, taskIndex: index, ...totals.current, answers: answers.current });

    const openTasks = () => {
        moved.current = true;
        if (!started) {
            totals.current = { mistakes: 0, hinted: false, startedAt: Date.now() };
            saveRun(0);
        }
        setStarted(true);
        setViewing(null);
        setStage("tasks");
    };

    const shown = viewing ?? taskIndex;
    const reviewing = shown < taskIndex;
    const reviewAnswer = reviewing ? answers.current[level.tasks[shown]!.id] : undefined;
    /** Show another task of this level; the one in progress is reached again with `null`. */
    const goTo = (index: number) => {
        moved.current = true;
        setViewing(index >= taskIndex ? null : index);
    };

    const finish = () => {
        writeRun(null);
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
                <h1
                    ref={lessonHeading}
                    tabIndex={-1}
                    className="font-display text-gm-ink text-2xl outline-none sm:text-3xl">
                    {pick(level.title)}
                </h1>
                <p className="text-gm-ink-soft">
                    <RichText text={pick(level.summary)} />
                </p>
                {guideForLevel(level.id) && (
                    <GuideLevelLink
                        guide={guideForLevel(level.id)!}
                        href={guidePath(guideForLevel(level.id)!.slug)}
                        Link={Link}
                    />
                )}
            </header>

            {stage === "lesson" && (
                <>
                    <Lesson blocks={level.lesson} />
                    <div>
                        <button type="button" className="btn-arcade btn-arcade-lime" onClick={openTasks}>
                            {started
                                ? t("level.resumeTasks", { n: taskIndex + 1 })
                                : t("level.startTasks", { n: level.tasks.length })}
                            <ArrowRight className="h-4 w-4 rtl:rotate-180" aria-hidden="true" />
                        </button>
                    </div>
                </>
            )}

            {started && stage !== "done" && (
                <div className={stage === "tasks" ? "flex flex-col gap-6" : "hidden"}>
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
                    <nav aria-label={t("level.taskNav")} className="flex flex-wrap gap-2">
                        {level.tasks.map((task, index) => {
                            const reachable = index === taskIndex || (index < taskIndex && !!answers.current[task.id]);
                            const current = index === shown;
                            return (
                                <button
                                    key={task.id}
                                    type="button"
                                    disabled={!reachable}
                                    aria-current={current ? "step" : undefined}
                                    aria-label={t("level.taskGo", { n: index + 1 })}
                                    onClick={() => goTo(index)}
                                    className={`focus-visible:outline-gm-cyan flex h-9 min-w-9 items-center justify-center gap-1 rounded-full border-2 px-2 text-sm font-bold tabular-nums focus-visible:outline-2 focus-visible:outline-offset-2 ${
                                        current
                                            ? "border-gm-cyan bg-gm-cyan/10 text-gm-ink"
                                            : index < taskIndex
                                              ? "border-gm-lime-edge text-gm-lime hover:bg-gm-lime/10"
                                              : "border-gm-line text-gm-ink-dim disabled:cursor-default"
                                    }`}>
                                    {index < taskIndex && !current ? (
                                        <Check className="h-3.5 w-3.5" aria-hidden="true" />
                                    ) : null}
                                    {(index + 1).toLocaleString(language)}
                                </button>
                            );
                        })}
                    </nav>
                    {reviewing && reviewAnswer && (
                        <TaskCard
                            key={`review-${level.tasks[shown]!.id}`}
                            task={level.tasks[shown]!}
                            number={shown + 1}
                            count={level.tasks.length}
                            review={reviewAnswer}
                            onDone={() => undefined}
                            onForward={() => goTo(shown + 1)}
                            onBack={shown > 0 ? () => goTo(shown - 1) : undefined}
                        />
                    )}
                    {/* Stays mounted while an earlier task is shown, so its answer and mistakes are kept. */}
                    <div className={reviewing ? "hidden" : undefined}>
                        <TaskCard
                            key={level.tasks[taskIndex]!.id}
                            task={level.tasks[taskIndex]!}
                            number={taskIndex + 1}
                            count={level.tasks.length}
                            last={taskIndex === level.tasks.length - 1}
                            focusOnMount={moved.current}
                            onBack={taskIndex > 0 ? () => goTo(taskIndex - 1) : undefined}
                            onSolved={answer => {
                                answers.current[level.tasks[taskIndex]!.id] = answer;
                            }}
                            onDone={({ mistakes, hinted }) => {
                                moved.current = true;
                                totals.current.mistakes += mistakes;
                                totals.current.hinted ||= hinted;
                                if (taskIndex === level.tasks.length - 1) finish();
                                else {
                                    saveRun(taskIndex + 1);
                                    setTaskIndex(taskIndex + 1);
                                }
                            }}
                        />
                    </div>
                    <button
                        type="button"
                        onClick={() => {
                            moved.current = true;
                            setStage("lesson");
                        }}
                        className="text-gm-ink-dim hover:text-gm-ink focus-visible:outline-gm-cyan inline-flex items-center gap-2 self-start rounded text-sm font-semibold focus-visible:outline-2 focus-visible:outline-offset-2">
                        <BookOpen className="h-4 w-4" aria-hidden="true" />
                        {t("level.backToLesson")}
                    </button>
                </div>
            )}

            {stage === "done" && result && (
                <section
                    className="gm-panel flex flex-col items-center gap-4 rounded-[1rem] px-4 py-8 text-center sm:px-8"
                    aria-live="polite">
                    <h2 ref={doneHeading} tabIndex={-1} className="font-display text-gm-lime text-2xl outline-none">
                        {t("level.done.title")}
                    </h2>
                    <StarRow stars={result.stars} size="h-9 w-9" label={t("level.stars", { n: result.stars })} />
                    <p className="text-gm-ink-soft text-sm">
                        {result.stars === 3
                            ? t("level.done.perfect")
                            : plural("level.done.mistakes", totals.current.mistakes)}
                    </p>
                    {result.earned.length > 0 && (
                        <ul className="flex flex-col gap-2">
                            {result.earned.map(id => {
                                const achievement = rustApp.achievements?.find(candidate => candidate.id === id);
                                if (!achievement) return null;
                                return (
                                    <li
                                        key={id}
                                        className="border-gm-gold-edge bg-gm-gold/10 text-gm-gold flex items-center gap-2 rounded-[1.25rem] border-2 px-4 py-1.5 text-sm font-bold">
                                        <Trophy className="h-4 w-4 shrink-0" aria-hidden="true" />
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
                                <ArrowRight className="h-4 w-4 rtl:rotate-180" aria-hidden="true" />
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
