"use client";

import { isLevelUnlocked, newlyEarned, starsFor } from "@mastery/app";
import { GuideLevelLink } from "@mastery/app/GuideLevelLink";
import { ArrowLeft, ArrowRight, BookOpen, Check, Home, Lock, NotebookText, RotateCcw, Trophy } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";

import { mathApp } from "~/app.config";
import { CalculatorDock } from "~/components/math/Calculator";
import { LessonView, Recap } from "~/components/lesson/LessonView";
import { RichText } from "~/components/RichText";
import { StarRow } from "~/components/StarRow";
import { TaskCard } from "~/components/tasks/TaskCard";
import { useI18n } from "~/contexts/LanguageContext";
import { calculatorAllowed, findLevelContent, findSection, levelPath } from "~/content/courses";
import { guideForLevel } from "~/content/guides";
import type { Task } from "~/content/types";
import { gradeTask, type Answer } from "~/lib/check";
import { guidePath } from "~/lib/guides";
import { progressStore, useHydrated, useProgress } from "~/lib/progress";
import { freshSeed, resolveTasks } from "~/lib/tasks";

type Stage = "lesson" | "tasks" | "done";

/** The run in progress, kept for this tab so that a reload does not throw away the tasks done so far. */
interface SavedRun {
    seed: number;
    index: number;
    mistakes: number;
    hinted: boolean;
    startedAt: number;
    override: boolean;
    stage: "lesson" | "tasks";
    /** The solved answers so far by task id, so earlier tasks can be looked at again after a reload. */
    answers?: Record<string, Solved>;
}

/** A solved task as it can be shown again: the answer, and whether the solution was shown instead. */
interface Solved {
    answer: Answer;
    revealed: boolean;
}

const runKey = (levelId: string) => `math-mastery-run-${levelId}`;

function readRun(levelId: string): SavedRun | null {
    try {
        const saved = JSON.parse(sessionStorage.getItem(runKey(levelId)) ?? "null") as SavedRun | null;
        return saved && Number.isFinite(saved.seed) && Number.isInteger(saved.index) ? saved : null;
    } catch {
        return null;
    }
}

function writeRun(levelId: string, run: SavedRun | null) {
    try {
        if (run) sessionStorage.setItem(runKey(levelId), JSON.stringify(run));
        else sessionStorage.removeItem(runKey(levelId));
    } catch {
        // Private mode or a full storage: the run just does not survive a reload.
    }
}

/** One level: its lesson, then its tasks one by one (fresh numbers each run), then the result. */
export function LevelView({ levelId }: { levelId: string }) {
    const { t, pick, count } = useI18n();
    const progress = useProgress();
    const hydrated = useHydrated();
    const entry = findLevelContent(levelId);
    const resolved = mathApp.findLevel(levelId);
    const [stage, setStage] = useState<Stage>("lesson");
    const [tasks, setTasks] = useState<Task[]>([]);
    const [run, setRun] = useState(0);
    const [taskIndex, setTaskIndex] = useState(0);
    const [override, setOverride] = useState(false);
    const [notes, setNotes] = useState(false);
    const totals = useRef({ mistakes: 0, hinted: false, startedAt: Date.now() });
    const seed = useRef(0);
    /** Solved answers by task id. Looking at an earlier task shows its answer again, read-only. */
    const answers = useRef<Record<string, Solved>>({});
    /** The earlier task being looked at, or null while the learner is on the task they are working on. */
    const [viewing, setViewing] = useState<number | null>(null);
    const [restored, setRestored] = useState(false);
    const [result, setResult] = useState<{ stars: 1 | 2 | 3; earned: readonly string[] } | null>(null);
    const entryForRun = findLevelContent(levelId);

    // After a reload, pick the run up where it was: same numbers, same task.
    useEffect(() => {
        const saved = readRun(levelId);
        const sources = entryForRun?.level.tasks;
        if (saved?.override) setOverride(true);
        if (saved && sources && saved.seed !== 0) {
            const again = resolveTasks(sources, saved.seed, levelId);
            if (saved.index < again.length) {
                seed.current = saved.seed;
                totals.current = { mistakes: saved.mistakes, hinted: saved.hinted, startedAt: saved.startedAt };
                // Keep only answers that still grade as right, so a stale entry can never break the card.
                const kept: Record<string, Solved> = {};
                for (const task of again) {
                    const entry = saved.answers?.[task.id];
                    if (!entry?.answer) continue;
                    try {
                        if (entry.revealed === true || gradeTask(task, entry.answer).correct)
                            kept[task.id] = { answer: entry.answer, revealed: entry.revealed === true };
                    } catch {
                        // A malformed entry is dropped; that task is then simply not offered for review.
                    }
                }
                answers.current = kept;
                setTasks(again);
                setTaskIndex(saved.index);
                setStage(saved.stage);
                setRun(1);
            }
        }
        setRestored(true);
        // Only once, on arrival: the run is written below whenever it moves on.
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    useEffect(() => {
        if (!restored) return;
        if (stage === "done" || (tasks.length === 0 && !override)) return writeRun(levelId, null);
        writeRun(levelId, {
            seed: seed.current,
            index: taskIndex,
            ...totals.current,
            override,
            stage: tasks.length === 0 ? "lesson" : stage,
            answers: answers.current,
        });
    }, [restored, stage, taskIndex, tasks, override, levelId]);

    if (!entry || !resolved) return null;
    const { level, course } = entry;
    const guide = guideForLevel(level.id);
    const section = findSection(level.id);
    // A level that a guide ends in is always open: its reader comes from a search result with nothing solved.
    const locked = hydrated && !override && !guide && !isLevelUnlocked(mathApp, progress, levelId);
    const done = progress.levels[levelId];
    const next = mathApp.levels[mathApp.levels.findIndex(candidate => candidate.level.id === levelId) + 1];
    const calculator = calculatorAllowed(course, level);

    if (locked) {
        // The first level of a course waits for the course before it.
        const before = resolved.previous ?? mathApp.requiredCourse(resolved.course) ?? resolved.course;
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

    const start = () => {
        if (tasks.length === 0 || stage === "done") {
            seed.current = freshSeed();
            setTasks(resolveTasks(level.tasks, seed.current, level.id));
            setTaskIndex(0);
            answers.current = {};
            totals.current = { mistakes: 0, hinted: false, startedAt: Date.now() };
            setRun(value => value + 1);
        }
        setViewing(null);
        setStage("tasks");
    };

    const shown = viewing ?? taskIndex;
    const reviewing = stage === "tasks" && shown < taskIndex;
    const reviewSolved = reviewing ? answers.current[tasks[shown]!.id] : undefined;
    /** Show another task of this level; the one in progress is reached again with `null`. */
    const goTo = (index: number) => {
        setViewing(index >= taskIndex ? null : index);
        // The heading of the task now shown takes the focus, once it is on screen.
        requestAnimationFrame(() => {
            const id = tasks[index]!.id;
            document.getElementById(index >= taskIndex ? `task-${id}` : `task-${id}-review`)?.focus();
        });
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
                    <Link
                        href={`/#course-${course.id}`}
                        className="hover:text-gm-cyan focus-visible:outline-gm-cyan rounded">
                        {pick(course.title)}
                    </Link>
                    <span aria-hidden="true">·</span>
                    {section && (
                        <>
                            <span>{pick(section.title)}</span>
                            <span aria-hidden="true">·</span>
                        </>
                    )}
                    <span>{t("level.of", { n: entry.index + 1, total: course.levels.length })}</span>
                    {done && (
                        <StarRow stars={done.stars} size="h-3.5 w-3.5" label={t("level.stars", { n: done.stars })} />
                    )}
                </p>
                <h1 className="font-display text-gm-ink text-2xl sm:text-3xl">{pick(level.title)}</h1>
                <p className="text-gm-ink-soft">
                    <RichText text={pick(level.summary)} />
                </p>
                {guide && <GuideLevelLink guide={guide} href={guidePath(guide.slug)} Link={Link} />}
                <div className="mt-1 flex flex-wrap items-center gap-3">
                    {calculator ? (
                        <CalculatorDock />
                    ) : (
                        <span className="text-gm-ink-dim text-xs">{t("level.noCalculator")}</span>
                    )}
                </div>
            </header>

            <ol className="grid grid-cols-3 gap-2" aria-label={t("level.steps")}>
                {(["lesson", "tasks", "done"] as const).map((step, index) => {
                    const order = { lesson: 0, tasks: 1, done: 2 }[stage];
                    const state = index === order ? "current" : index < order ? "past" : "ahead";
                    return (
                        <li
                            key={step}
                            aria-current={state === "current" ? "step" : undefined}
                            className={`flex items-center gap-2 rounded-full border-2 px-3 py-1.5 text-xs font-bold sm:text-sm ${
                                state === "current"
                                    ? "border-gm-cyan bg-gm-cyan/10 text-gm-ink"
                                    : state === "past"
                                      ? "border-gm-lime-edge text-gm-lime"
                                      : "border-gm-line text-gm-ink-dim"
                            }`}>
                            <span className="tabular-nums">{count(index + 1)}.</span>
                            <span className="min-w-0 leading-tight [overflow-wrap:anywhere]">
                                {step === "tasks"
                                    ? t("level.step.tasks", { n: level.tasks.length })
                                    : t(`level.step.${step}`)}
                            </span>
                        </li>
                    );
                })}
            </ol>

            {stage === "lesson" && (
                <>
                    <LessonView level={level} />
                    <div className="gm-panel flex flex-col items-start gap-3 rounded-[1rem] p-5">
                        <p className="text-gm-ink-soft text-sm">{t("level.ready", { n: level.tasks.length })}</p>
                        <button type="button" className="btn-arcade btn-arcade-lime" onClick={start}>
                            {tasks.length > 0
                                ? t("level.backToTasks")
                                : t("level.startTasks", { n: level.tasks.length })}
                            <ArrowRight className="h-4 w-4 rtl:rotate-180" aria-hidden="true" />
                        </button>
                    </div>
                    <nav className="flex flex-wrap justify-between gap-3 text-sm" aria-label={t("level.neighbours")}>
                        {resolved.previous ? (
                            <Link
                                href={levelPath(resolved.previous.id)}
                                className="text-gm-ink-dim hover:text-gm-ink focus-visible:outline-gm-cyan inline-flex items-center gap-2 rounded font-semibold focus-visible:outline-2 focus-visible:outline-offset-2">
                                <ArrowLeft className="h-4 w-4 rtl:rotate-180" aria-hidden="true" />
                                {pick(resolved.previous.title)}
                            </Link>
                        ) : (
                            <span />
                        )}
                        {next && (
                            <Link
                                href={levelPath(next.level.id)}
                                className="text-gm-ink-dim hover:text-gm-ink focus-visible:outline-gm-cyan inline-flex items-center gap-2 rounded font-semibold focus-visible:outline-2 focus-visible:outline-offset-2">
                                {pick(next.level.title)}
                                <ArrowRight className="h-4 w-4 rtl:rotate-180" aria-hidden="true" />
                            </Link>
                        )}
                    </nav>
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
                    <nav aria-label={t("level.taskNav")} className="flex flex-wrap gap-2">
                        {tasks.map((task, index) => {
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
                                    {count(index + 1)}
                                </button>
                            );
                        })}
                    </nav>
                    {reviewing && reviewSolved && (
                        <TaskCard
                            key={`review-${run}-${tasks[shown]!.id}`}
                            task={tasks[shown]!}
                            number={shown + 1}
                            count={tasks.length}
                            review={reviewSolved}
                            onDone={() => undefined}
                            onForward={() => goTo(shown + 1)}
                            onBack={shown > 0 ? () => goTo(shown - 1) : undefined}
                        />
                    )}
                    {/* Stays mounted while an earlier task is shown, so its answer and mistakes are kept. */}
                    <div className={reviewing ? "hidden" : undefined}>
                        <TaskCard
                            key={`${run}-${tasks[taskIndex]!.id}`}
                            task={tasks[taskIndex]!}
                            number={taskIndex + 1}
                            count={tasks.length}
                            last={taskIndex === tasks.length - 1}
                            notes={level.guide?.recap}
                            onBack={taskIndex > 0 ? () => goTo(taskIndex - 1) : undefined}
                            onSolved={solved => {
                                answers.current[tasks[taskIndex]!.id] = solved;
                            }}
                            onDone={({ mistakes, hinted }) => {
                                totals.current.mistakes += mistakes;
                                totals.current.hinted ||= hinted;
                                if (taskIndex === tasks.length - 1) finish();
                                else setTaskIndex(taskIndex + 1);
                            }}
                        />
                    </div>
                    <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
                        {level.guide && (
                            <button
                                type="button"
                                aria-expanded={notes}
                                aria-controls="level-notes"
                                onClick={() => setNotes(!notes)}
                                className="text-gm-ink-soft hover:text-gm-ink focus-visible:outline-gm-cyan inline-flex items-center gap-2 rounded text-sm font-semibold focus-visible:outline-2 focus-visible:outline-offset-2">
                                <NotebookText className="h-4 w-4" aria-hidden="true" />
                                {notes ? t("level.notes.hide") : t("level.notes.show")}
                            </button>
                        )}
                        <button
                            type="button"
                            onClick={() => setStage("lesson")}
                            className="text-gm-ink-dim hover:text-gm-ink focus-visible:outline-gm-cyan inline-flex items-center gap-2 rounded text-sm font-semibold focus-visible:outline-2 focus-visible:outline-offset-2">
                            <BookOpen className="h-4 w-4" aria-hidden="true" />
                            {t("level.backToLesson")}
                        </button>
                    </div>
                    {level.guide && notes && (
                        <div id="level-notes">
                            <Recap guide={level.guide} />
                        </div>
                    )}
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
                                        <Trophy className="h-4 w-4 shrink-0" aria-hidden="true" />
                                        {t("level.done.achievement", { title: pick(achievement.title) })}
                                    </li>
                                );
                            })}
                        </ul>
                    )}
                    <div className="mt-2 flex flex-wrap justify-center gap-3">
                        {next ? (
                            <Link href={levelPath(next.level.id)} className="btn-arcade btn-arcade-lime py-2">
                                {t("level.done.next", { title: pick(next.level.title) })}
                                <ArrowRight className="h-4 w-4 shrink-0 rtl:rotate-180" aria-hidden="true" />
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
