"use client";

import { newlyEarned } from "@mastery/app/achievements";
import { isLevelUnlocked, nextOpenLevel } from "@mastery/app/progress";
import { useAppProgress } from "@mastery/app/store";
import { ArrowLeft, ArrowRight, ClipboardCheck, Lock, Trophy } from "lucide-react";
import Link from "next/link";
import { useCallback, useState } from "react";

import { apiApp } from "~/app.config";
import { PageLayout } from "~/components/layout/PageLayout";
import { StarRow } from "~/components/StarRow";
import { examPath, findLevelContent, levelPath } from "~/content";
import { useI18n } from "~/contexts/LanguageContext";
import { starsFor } from "~/lib/grade";
import { estimateMinutes, KIND_ICONS, kindKey } from "~/lib/levels";
import { progressStore, useHydrated } from "~/lib/progress";

import { clearSavedSession } from "~/lib/useWorkbench";

import { ChallengeView, sessionKey } from "./ChallengeView";
import { QuizView } from "./QuizView";

export function LevelPage({ id }: { id: string }) {
    const { t, pick } = useI18n();
    const progress = useAppProgress(progressStore);
    const hydrated = useHydrated();
    const [earned, setEarned] = useState<readonly string[]>([]);
    // Bumped by "Replay" so a task starts from a clean server.
    const [run, setRun] = useState(0);

    const entry = findLevelContent(id);
    const resolved = apiApp.findLevel(id);

    // A level counts the first time it is solved; stars only ever go up (the store keeps the best).
    const solved = useCallback(
        (mistakes: number) => {
            const before = progressStore.read();
            const after = progressStore.complete(id, starsFor(mistakes));
            setEarned(current => [...new Set([...current, ...newlyEarned(apiApp, before, after)])]);
        },
        [id],
    );

    if (!entry || !resolved) {
        return (
            <PageLayout>
                <p className="container mx-auto px-4 py-20 text-center">{t("level.unknown")}</p>
            </PageLayout>
        );
    }

    const { level, course } = entry;
    const record = progress.levels[id];
    const unlocked = hydrated && isLevelUnlocked(apiApp, progress, id);
    const Icon = KIND_ICONS[kindKey(level)];

    // Navigation: the level before, the level after (possibly in the next course) or the course's exam.
    const all = apiApp.levels;
    const position = all.findIndex(item => item.level.id === id);
    const previous = course.levels[resolved.index - 1];
    const following = all[position + 1];
    const lastOfCourse = resolved.index === course.levels.length - 1;
    const next = nextOpenLevel(apiApp, progress, resolved.course);
    const onward = lastOfCourse
        ? { href: examPath(course.id), label: t("level.toExam") }
        : following
          ? { href: levelPath(following.level.id), label: t("level.next") }
          : null;
    const replay = () => {
        clearSavedSession(sessionKey(id));
        setRun(value => value + 1);
    };

    return (
        <PageLayout>
            <div className="container mx-auto px-4 py-8 sm:py-12">
                <div className="mx-auto max-w-6xl">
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
                            <span className="text-gm-ink-dim font-semibold">{t("level.minutes", { count: estimateMinutes(level) })}</span>
                        </p>
                        <h1 className="font-display text-gm-ink mt-2 text-[clamp(1.7rem,4vw,2.75rem)] leading-[1.05] [text-wrap:balance]">
                            {pick(level.title)}
                        </h1>
                        {level.kind === "quiz" && <p className="text-gm-ink-soft mt-2 max-w-2xl">{pick(level.story)}</p>}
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
                                <Link href={levelPath(next.level.id)} className="btn-arcade btn-arcade-cyan btn-arcade-sm">
                                    {t("level.locked.go")}
                                </Link>
                            )}
                        </div>
                    ) : (
                        <div key={run}>
                            {level.kind === "challenge" && <ChallengeView level={level} onSolved={solved} next={onward} />}
                            {level.kind === "quiz" && <QuizView level={level} onSolved={solved} />}
                        </div>
                    )}

                    {earned.length > 0 && (
                        <ul className="mt-5 grid gap-2" aria-live="polite">
                            {earned.map(achievementId => {
                                const achievement = apiApp.achievements?.find(item => item.id === achievementId);
                                if (!achievement) return null;
                                return (
                                    <li
                                        key={achievementId}
                                        className="bg-gm-deep border-gm-gold-edge flex items-center gap-3 rounded-[0.9rem] border-2 px-4 py-3">
                                        <Trophy className="text-gm-gold h-5 w-5 shrink-0" aria-hidden="true" />
                                        <span>
                                            <span className="text-gm-gold block font-bold">{pick(achievement.title)}</span>
                                            <span className="text-gm-ink-soft block text-sm">{pick(achievement.description)}</span>
                                        </span>
                                    </li>
                                );
                            })}
                        </ul>
                    )}

                    {hydrated && unlocked && (
                        <nav className="mt-8 flex flex-wrap items-center justify-between gap-3" aria-label={t("level.back")}>
                            {previous ? (
                                <Link href={levelPath(previous.id)} className="btn-arcade btn-arcade-night btn-arcade-sm">
                                    <ArrowLeft className="h-4 w-4 rtl:rotate-180" aria-hidden="true" />
                                    {t("level.prev")}
                                </Link>
                            ) : (
                                <span />
                            )}
                            <span className="flex flex-wrap items-center gap-3">
                                {record && (
                                    <button type="button" onClick={replay} className="btn-arcade btn-arcade-night btn-arcade-sm">
                                        {t("level.replay")}
                                    </button>
                                )}
                                {record && lastOfCourse ? (
                                    <Link href={examPath(course.id)} className="btn-arcade btn-arcade-lime btn-arcade-sm">
                                        <ClipboardCheck className="h-4 w-4" aria-hidden="true" />
                                        {t("level.toExam")}
                                    </Link>
                                ) : record && following ? (
                                    <Link href={levelPath(following.level.id)} className="btn-arcade btn-arcade-lime btn-arcade-sm">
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
