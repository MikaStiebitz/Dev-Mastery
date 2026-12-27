"use client";

import { newlyEarned } from "@mastery/app/achievements";
import { GuideLevelLink } from "@mastery/app/GuideLevelLink";
import { starsFor } from "@mastery/app/progress";
import { ArrowRight, BookOpen, Lock, PartyPopper, Trophy } from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";

import { terminalApp } from "~/app.config";
import { PageLayout } from "~/components/layout/PageLayout";
import { RichText } from "~/components/RichText";
import { StarRow } from "~/components/StarRow";
import { useI18n } from "~/contexts/LanguageContext";
import type { Level } from "~/content";
import { guideForLevel } from "~/content/guides";
import { guidePath } from "~/lib/guides";
import { afterLevel } from "~/lib/levelPaths";
import { progressStore, useHydrated } from "~/lib/progress";
import { isLevelUnlocked } from "@mastery/app/progress";
import { separator } from "@mastery/i18n/languages";
import { useProgress } from "~/lib/progress";

export interface Completion {
    stars: 1 | 2 | 3;
    earned: string[];
}

/** Records a finished level and reports the stars and any new achievements. */
export function useCompletion(level: Level) {
    const { pick } = useI18n();
    const [completion, setCompletion] = useState<Completion | null>(null);
    const finish = useCallback(
        (mistakes: number, capStars = false) => {
            const before = progressStore.read();
            const stars = (capStars ? 1 : starsFor(mistakes)) as 1 | 2 | 3;
            const after = progressStore.complete(level.id, stars);
            const earned = newlyEarned(terminalApp, before, after)
                .map(id => terminalApp.achievements?.find(achievement => achievement.id === id))
                .filter((achievement): achievement is NonNullable<typeof achievement> => Boolean(achievement))
                .map(achievement => pick(achievement.title));
            const record = after.levels[level.id];
            setCompletion({ stars: (record?.stars ?? stars) as 1 | 2 | 3, earned });
        },
        [level.id, pick],
    );
    return { completion, finish };
}

/** The frame of a level page: header, lock check, and the success banner. */
export function LevelShell({ level, completion, children }: { level: Level; completion: Completion | null; children: ReactNode }) {
    const { t, language, pick } = useI18n();
    const progress = useProgress();
    const hydrated = useHydrated();
    const entry = terminalApp.findLevel(level.id);
    const guide = guideForLevel(level.id);
    // A level that a guide ends in is always open: its reader comes from a search result with nothing solved.
    const locked = hydrated && !guide && !isLevelUnlocked(terminalApp, progress, level.id);
    const next = afterLevel(level.id);
    const total = entry ? terminalApp.courseLevels(entry.course).length : 0;
    const nextLink = useRef<HTMLAnchorElement>(null);
    // The banner appears above the task, often out of sight on a phone: bring it into view with the
    // way on in focus, so Enter goes to the next level.
    useEffect(() => {
        if (completion) nextLink.current?.focus();
    }, [completion]);

    if (locked) {
        return (
            <PageLayout>
                <section className="container mx-auto flex max-w-xl flex-col items-center gap-4 px-4 py-20 text-center">
                    <Lock className="text-gm-gold h-10 w-10" aria-hidden="true" />
                    <h1 className="font-display text-gm-ink text-2xl">{t("level.locked.title")}</h1>
                    <p className="text-gm-ink-soft">{t("level.locked.body")}</p>
                    <Link href="/#courses" className="btn-arcade btn-arcade-lime">
                        {t("level.locked.go")}
                    </Link>
                </section>
            </PageLayout>
        );
    }

    return (
        <PageLayout>
            <div className="container mx-auto px-4 py-6">
                <header className="mb-4 flex flex-wrap items-center gap-x-4 gap-y-2 pe-8 sm:pe-0">
                    <Link
                        href="/#courses"
                        className="text-gm-ink-soft hover:text-gm-ink focus-visible:outline-gm-cyan inline-flex items-center gap-1.5 rounded-lg text-sm font-semibold focus-visible:outline-3 focus-visible:outline-offset-2">
                        <BookOpen className="h-4 w-4" aria-hidden="true" />
                        {t("level.back")}
                    </Link>
                    {entry ? (
                        <span className="text-gm-ink-dim text-sm">
                            {pick(entry.course.title)}
                            {separator(language)}
                            {t("level.number", { n: entry.index + 1, total })}
                        </span>
                    ) : null}
                </header>
                <div className="mb-5">
                    <h1 className="font-display text-gm-ink text-2xl sm:text-3xl">{pick(level.title)}</h1>
                    {guide && <GuideLevelLink guide={guide} href={guidePath(guide.slug)} Link={Link} />}
                </div>

                {completion ? (
                    <div role="status" className="border-gm-lime-edge bg-gm-lime text-gm-void mb-4 flex flex-wrap items-center gap-x-4 gap-y-3 rounded-2xl border-2 px-4 py-3">
                        <PartyPopper className="h-6 w-6 shrink-0" aria-hidden="true" />
                        <div className="me-auto">
                            <p className="font-display text-lg">{t("level.solved")}</p>
                            <div className="flex items-center gap-2 text-sm font-semibold">
                                <StarRow stars={completion.stars} tone="onLime" label={t("level.solved.stars", { stars: completion.stars })} />
                                <span>{t("level.solved.stars", { stars: completion.stars })}</span>
                            </div>
                            {completion.earned.map(title => (
                                <p key={title} className="mt-1 flex items-center gap-1.5 text-sm font-semibold">
                                    <Trophy className="h-4 w-4" aria-hidden="true" />
                                    {t("level.earned", { title })}
                                </p>
                            ))}
                            {level.after ? (
                                <p className="mt-1 text-sm">
                                    <RichText text={pick(level.after)} />
                                </p>
                            ) : null}
                        </div>
                        <Link ref={nextLink} href={next.href} className="btn-arcade btn-arcade-night">
                            {next.kind === "level" ? t("level.next") : next.kind === "exam" ? t("level.takeExam") : t("level.toCourse")}
                            <ArrowRight className="h-4 w-4 rtl:rotate-180" aria-hidden="true" />
                        </Link>
                    </div>
                ) : null}

                {children}
            </div>
        </PageLayout>
    );
}
