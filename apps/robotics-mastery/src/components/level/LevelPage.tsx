"use client";

import { newlyEarned } from "@mastery/app/achievements";
import { GuideLevelLink } from "@mastery/app/GuideLevelLink";
import { isLevelUnlocked, nextOpenLevel, starsFor } from "@mastery/app/progress";
import { useAppProgress } from "@mastery/app/store";
import { ArrowLeft, ArrowRight, ClipboardCheck, Lock, Trophy } from "lucide-react";
import Link from "next/link";
import { useState } from "react";

import { roboticsApp } from "~/app.config";
import { FilterView, PidView } from "~/components/exercises/ControlViews";
import { BridgeView, CircuitView, PwmView } from "~/components/exercises/ElectronicsViews";
import { ArmView, DriveView, FrameView } from "~/components/exercises/KinematicsViews";
import { AstarView } from "~/components/exercises/AstarView";
import { MatchView } from "~/components/exercises/MatchView";
import { NumericView } from "~/components/exercises/NumericView";
import { OrderView } from "~/components/exercises/OrderView";
import { PageLayout } from "~/components/layout/PageLayout";
import { StarRow } from "~/components/StarRow";
import { examPath, findLevelContent, levelPath, type ExerciseLevel } from "~/content";
import { guideForLevel } from "~/content/guides";
import { useI18n } from "~/contexts/LanguageContext";
import { guidePath } from "~/lib/guides";
import { estimateMinutes, KIND_ICONS, kindKey } from "~/lib/levels";
import { progressStore, useHydrated } from "~/lib/progress";

import { LessonView } from "./LessonView";
import { QuizView } from "./QuizView";

export function LevelPage({ id }: { id: string }) {
    const { t, pick } = useI18n();
    const progress = useAppProgress(progressStore);
    const hydrated = useHydrated();
    const [earned, setEarned] = useState<readonly string[]>([]);
    // Bumped by "Replay" so the exercise starts from a clean state.
    const [run, setRun] = useState(0);

    const entry = findLevelContent(id);
    const resolved = roboticsApp.findLevel(id);
    if (!entry || !resolved) {
        return (
            <PageLayout>
                <p className="container mx-auto px-4 py-20 text-center">{t("level.unknown")}</p>
            </PageLayout>
        );
    }

    const { level, course } = entry;
    const guide = guideForLevel(level.id);
    const record = progress.levels[id];
    // A level that a guide ends in is always open: its reader comes from a search result with nothing solved.
    const unlocked = hydrated && (Boolean(guide) || isLevelUnlocked(roboticsApp, progress, id));
    const Icon = KIND_ICONS[kindKey(level)];

    const finish = (stars: 1 | 2 | 3) => {
        const before = progressStore.read();
        const after = progressStore.complete(id, stars);
        setEarned(current => [...new Set([...current, ...newlyEarned(roboticsApp, before, after)])]);
    };
    const solved = (mistakes: number) => finish(starsFor(mistakes));

    // Navigation: the level before, the level after (possibly in the next course) or the course's exam.
    const all = roboticsApp.levels;
    const position = all.findIndex(item => item.level.id === id);
    const previous = course.levels[resolved.index - 1];
    const following = all[position + 1];
    const lastOfCourse = resolved.index === course.levels.length - 1;
    const next = nextOpenLevel(roboticsApp, progress, resolved.course);

    return (
        <PageLayout>
            <div className="container mx-auto px-4 py-8 sm:py-12">
                <div className="mx-auto max-w-4xl">
                    <Link
                        href={`/#course-${course.id}`}
                        className="text-gm-ink-soft hover:text-gm-ink focus-visible:outline-gm-cyan -ms-1 inline-flex min-h-11 items-center gap-2 rounded-lg px-1 text-sm font-semibold focus-visible:outline-3 focus-visible:outline-offset-2">
                        <ArrowLeft className="h-4 w-4 rtl:rotate-180" aria-hidden="true" />
                        {pick(course.title)}
                    </Link>

                    <header className="mt-2 mb-6">
                        <p className="text-gm-cyan flex flex-wrap items-center gap-x-3 gap-y-1 text-sm font-bold">
                            <span className="inline-flex items-center gap-1.5">
                                <Icon className="h-4 w-4" aria-hidden="true" />
                                {t(`kind.${kindKey(level)}`)}
                            </span>
                            <span className="text-gm-ink-dim font-semibold">
                                {t("level.of", { index: resolved.index + 1, count: course.levels.length })}
                            </span>
                            <span className="text-gm-ink-dim font-semibold">
                                {t("level.minutes", { count: estimateMinutes(level) })}
                            </span>
                        </p>
                        <h1 className="font-display text-gm-ink mt-2 text-[clamp(1.7rem,4vw,2.75rem)] leading-[1.05] [text-wrap:balance] [overflow-wrap:anywhere] hyphens-auto">
                            {pick(level.title)}
                        </h1>
                        <p className="text-gm-ink-soft mt-2 max-w-2xl">{pick(level.summary)}</p>
                        {guide && <GuideLevelLink guide={guide} href={guidePath(guide.slug)} Link={Link} />}
                        {record && (
                            <p className="text-gm-lime mt-3 flex items-center gap-3 text-sm font-bold">
                                {t("level.done")}
                                <StarRow stars={record.stars} label={t("stars.label", { count: record.stars })} />
                            </p>
                        )}
                    </header>

                    {!hydrated ? (
                        <div className="gm-panel h-64 animate-pulse motion-reduce:animate-none" aria-hidden="true" />
                    ) : !unlocked ? (
                        <div className="gm-panel flex flex-col items-start gap-3 p-6" role="status">
                            <Lock className="text-gm-ink-dim h-6 w-6" aria-hidden="true" />
                            <h2 className="font-display text-gm-ink text-xl">{t("level.locked.title")}</h2>
                            <p className="text-gm-ink-soft">{t("level.locked.body")}</p>
                            {next && (
                                <Link
                                    href={levelPath(next.level.id)}
                                    className="btn-arcade btn-arcade-cyan btn-arcade-sm">
                                    {t("level.locked.go")}
                                </Link>
                            )}
                        </div>
                    ) : (
                        <div key={run}>
                            {level.kind === "lesson" && (
                                <LessonView level={level} done={Boolean(record)} onFinish={() => finish(3)} />
                            )}
                            {level.kind === "quiz" && <QuizView level={level} onSolved={solved} />}
                            {level.kind === "exercise" && <ExerciseSwitch level={level} onSolved={solved} />}
                        </div>
                    )}

                    {earned.length > 0 && (
                        <ul className="mt-5 grid gap-2" aria-live="polite">
                            {earned.map(achievementId => {
                                const achievement = roboticsApp.achievements?.find(item => item.id === achievementId);
                                if (!achievement) return null;
                                return (
                                    <li
                                        key={achievementId}
                                        className="bg-gm-deep border-gm-gold-edge flex items-center gap-3 rounded-[0.9rem] border-2 px-4 py-3">
                                        <Trophy className="text-gm-gold h-5 w-5 shrink-0" aria-hidden="true" />
                                        <span>
                                            <span className="text-gm-gold block font-bold">
                                                {pick(achievement.title)}
                                            </span>
                                            <span className="text-gm-ink-soft block text-sm">
                                                {pick(achievement.description)}
                                            </span>
                                        </span>
                                    </li>
                                );
                            })}
                        </ul>
                    )}

                    {hydrated && unlocked && (
                        <nav
                            className="mt-8 flex flex-wrap items-center justify-between gap-3"
                            aria-label={t("level.back")}>
                            {previous ? (
                                <Link
                                    href={levelPath(previous.id)}
                                    className="btn-arcade btn-arcade-night btn-arcade-sm">
                                    <ArrowLeft className="h-4 w-4 rtl:rotate-180" aria-hidden="true" />
                                    {t("level.prev")}
                                </Link>
                            ) : (
                                <span />
                            )}
                            <span className="flex flex-wrap items-center gap-3">
                                {record && level.kind === "exercise" && (
                                    <button
                                        type="button"
                                        onClick={() => setRun(value => value + 1)}
                                        className="btn-arcade btn-arcade-night btn-arcade-sm">
                                        {t("level.replay")}
                                    </button>
                                )}
                                {record && lastOfCourse ? (
                                    <Link
                                        href={examPath(course.id)}
                                        className="btn-arcade btn-arcade-lime btn-arcade-sm">
                                        <ClipboardCheck className="h-4 w-4" aria-hidden="true" />
                                        {t("level.toExam")}
                                    </Link>
                                ) : record && following ? (
                                    <Link
                                        href={levelPath(following.level.id)}
                                        className="btn-arcade btn-arcade-lime btn-arcade-sm">
                                        {t("level.next")}
                                        <ArrowRight className="h-4 w-4 rtl:rotate-180" aria-hidden="true" />
                                    </Link>
                                ) : null}
                            </span>
                        </nav>
                    )}
                </div>
            </div>
        </PageLayout>
    );
}

export function ExerciseSwitch({ level, onSolved }: { level: ExerciseLevel; onSolved: (mistakes: number) => void }) {
    const exercise = level.exercise;
    switch (exercise.kind) {
        case "numeric":
            return <NumericView exercise={exercise} onSolved={onSolved} />;
        case "circuit":
            return <CircuitView exercise={exercise} onSolved={onSolved} />;
        case "pwm":
            return <PwmView exercise={exercise} onSolved={onSolved} />;
        case "hbridge":
            return <BridgeView exercise={exercise} onSolved={onSolved} />;
        case "frame":
            return <FrameView exercise={exercise} onSolved={onSolved} />;
        case "arm":
            return <ArmView exercise={exercise} onSolved={onSolved} />;
        case "diffdrive":
            return <DriveView exercise={exercise} onSolved={onSolved} />;
        case "pid":
            return <PidView exercise={exercise} onSolved={onSolved} />;
        case "filter":
            return <FilterView exercise={exercise} onSolved={onSolved} />;
        case "order":
            return <OrderView exercise={exercise} seed={level.id} onSolved={onSolved} />;
        case "astar":
            return <AstarView exercise={exercise} onSolved={onSolved} />;
        case "match":
            return <MatchView exercise={exercise} seed={level.id} onSolved={onSolved} />;
    }
}
