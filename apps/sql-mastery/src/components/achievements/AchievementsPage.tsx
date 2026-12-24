"use client";

import { outOf } from "@mastery/i18n/numbers";
import { Lock, Star, Trophy } from "lucide-react";
import Link from "next/link";
import { useMemo } from "react";

import { useI18n } from "~/contexts/LanguageContext";
import { getAchievements, maxStars, totalStars } from "~/lib/achievements";
import { accountsEnabled } from "~/lib/accountSync";
import { useHydrated, useProgress } from "~/lib/progress";

import { PageLayout } from "../layout/PageLayout";
import { ACHIEVEMENT_ICONS } from "./achievementIcons";
import { CertificatesHub } from "./CertificatesHub";

/** /achievements/: every milestone, how close the locked ones are, and the star total. */
export function AchievementsPage() {
    const { t, language } = useI18n();
    const progress = useProgress();
    const hydrated = useHydrated();
    // The static HTML never depends on this device: a first render shows everything locked.
    const achievements = useMemo(
        () => getAchievements(hydrated ? progress : { version: 1, levels: {} }),
        [hydrated, progress],
    );

    const unlocked = achievements.filter(a => a.unlocked).length;
    const stars = hydrated ? totalStars(progress) : 0;
    const number = (value: number) => value.toLocaleString(language);

    return (
        <PageLayout>
            <section className="container mx-auto px-4 pt-10 pb-24 sm:pt-14">
                <div className="mx-auto max-w-4xl space-y-8">
                    <header>
                        <h1 className="font-display text-gm-ink text-[clamp(2rem,5vw,3.25rem)] leading-none tracking-[0.01em] [overflow-wrap:anywhere] sm:[overflow-wrap:normal]">
                            {t("achievements.title")}
                        </h1>
                        <p className="text-gm-ink-soft mt-4 max-w-[42rem] text-lg leading-relaxed text-pretty">
                            {t("achievements.lead")}
                        </p>
                    </header>

                    <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
                        <p
                            className="text-gm-ink flex items-center gap-2 font-semibold"
                            data-testid="achievements-count">
                            <Trophy className="text-gm-gold h-5 w-5" aria-hidden="true" />
                            {t("achievements.unlocked", { count: unlocked, total: achievements.length })}
                        </p>
                        <p className="text-gm-ink-soft flex items-center gap-2 text-sm font-semibold">
                            <Star className="fill-gm-gold text-gm-gold h-4 w-4" aria-hidden="true" />
                            {t("achievements.stars", { count: number(stars), max: number(maxStars()) })}
                        </p>
                        {accountsEnabled() && (
                            <Link href="/leaderboard/" className="btn-arcade btn-arcade-sm ms-auto">
                                {t("achievements.toLeaderboard")}
                            </Link>
                        )}
                    </div>

                    {hydrated && unlocked === 0 && (
                        <p className="text-gm-ink-soft text-sm">{t("achievements.empty")}</p>
                    )}

                    <CertificatesHub />

                    <section className="sheet overflow-hidden shadow-[0_6px_0_var(--color-gm-line)]">
                        <div className="sheet-head">
                            <span className="sheet-tab">{String(achievements.length).padStart(2, "0")}</span>
                            <h2 className="sheet-title">{t("achievements.title")}</h2>
                        </div>
                        <ul>
                            {achievements.map(achievement => {
                                const Icon = ACHIEVEMENT_ICONS[achievement.id];
                                const showBar = !achievement.unlocked && achievement.target > 1;
                                return (
                                    <li
                                        key={achievement.id}
                                        data-testid={`achievement-${achievement.id}`}
                                        data-unlocked={achievement.unlocked}
                                        className={`border-gm-rule flex items-start gap-3 border-b px-4 py-4 last:border-b-0 ${
                                            achievement.unlocked ? "" : "opacity-75"
                                        }`}>
                                        <span
                                            className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-[6px] border-2 ${
                                                achievement.unlocked
                                                    ? "border-gm-gold-edge bg-gm-gold text-gm-void"
                                                    : "border-gm-line bg-gm-void text-gm-ink-dim"
                                            }`}
                                            aria-hidden="true">
                                            {achievement.unlocked ? (
                                                <Icon className="h-5 w-5" />
                                            ) : (
                                                <Lock className="h-4 w-4" />
                                            )}
                                        </span>
                                        <div className="min-w-0 flex-1">
                                            <h3 className="text-gm-ink font-semibold">
                                                {t(`achievement.${achievement.id}.name`)}
                                                <span className="sr-only">
                                                    {" "}
                                                    (
                                                    {achievement.unlocked
                                                        ? t("achievements.state.unlocked")
                                                        : t("achievements.state.locked")}
                                                    )
                                                </span>
                                            </h3>
                                            <p className="text-gm-ink-soft mt-0.5 text-sm leading-relaxed">
                                                {t(`achievement.${achievement.id}.desc`)}
                                            </p>
                                            {showBar && (
                                                <div className="mt-2 flex items-center gap-2">
                                                    <span
                                                        className="bg-gm-void border-gm-line block h-2 max-w-64 flex-1 overflow-hidden rounded-full border"
                                                        role="progressbar"
                                                        aria-valuemin={0}
                                                        aria-valuemax={achievement.target}
                                                        aria-valuenow={achievement.current}
                                                        aria-label={t(`achievement.${achievement.id}.name`)}>
                                                        <span
                                                            className="bg-gm-cyan block h-full"
                                                            style={{
                                                                width: `${Math.round((achievement.current / achievement.target) * 100)}%`,
                                                            }}
                                                        />
                                                    </span>
                                                    <span className="text-gm-ink-dim text-xs tabular-nums">
                                                        {outOf(achievement.current, achievement.target, language)}
                                                    </span>
                                                </div>
                                            )}
                                        </div>
                                    </li>
                                );
                            })}
                        </ul>
                    </section>
                </div>
            </section>
        </PageLayout>
    );
}
