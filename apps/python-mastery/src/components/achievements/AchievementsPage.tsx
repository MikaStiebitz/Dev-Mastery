"use client";

import { achievementStates, summarize } from "@mastery/app";
import { certificates } from "@mastery/app/certificate";
import { localize } from "@mastery/app/registry";
import { outOf, percentText } from "@mastery/i18n/numbers";
import { Award, Lock, Star, Trophy } from "lucide-react";
import Link from "next/link";

import { pythonApp } from "~/app.config";
import { useI18n } from "~/contexts/LanguageContext";
import { useHydrated, useProgress } from "~/lib/progress";

import { PageLayout } from "../layout/PageLayout";

export function AchievementsPage() {
    const { t, pick, language } = useI18n();
    const progress = useProgress();
    const hydrated = useHydrated();
    const states = achievementStates(pythonApp, hydrated ? progress : { version: 1, levels: {} });
    const earnedCount = states.filter(state => state.earned).length;
    const total = summarize(pythonApp, progress);
    const earnedCertificates = hydrated ? certificates(pythonApp, progress) : [];
    /** In the digits of the language, like the numbers inside sentences. */
    const number = (value: number) => value.toLocaleString(language, { useGrouping: false });

    return (
        <PageLayout>
            <section className="container mx-auto px-4 py-8">
                <h1 className="font-display text-gm-ink flex items-center gap-3 text-2xl sm:text-3xl">
                    <Trophy className="text-gm-gold h-7 w-7" aria-hidden="true" />
                    {t("achievements.title")}
                </h1>
                <p className="text-gm-ink-soft mt-1 text-sm">
                    {t("achievements.summary", { earned: earnedCount, total: states.length })}
                </p>

                <dl className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
                    {[
                        [t("achievements.stat.levels"), outOf(hydrated ? total.done : 0, total.total, language)],
                        [t("achievements.stat.stars"), outOf(hydrated ? total.stars : 0, total.maxStars, language)],
                        [t("achievements.stat.xp"), number(hydrated ? total.xp : 0)],
                        [t("achievements.stat.exams"), number(hydrated ? Object.keys(progress.exams ?? {}).length : 0)],
                    ].map(([label, value], index) => (
                        <div key={index} className="gm-panel p-3">
                            <dt className="text-gm-ink-dim text-xs font-bold uppercase">{label}</dt>
                            <dd className="font-display text-gm-ink mt-1 text-xl tabular-nums">{value}</dd>
                        </div>
                    ))}
                </dl>

                <ul className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                    {states.map(({ achievement, earned }) => (
                        <li
                            key={achievement.id}
                            className={`flex items-start gap-3 rounded-[0.9rem] border-2 p-3.5 ${
                                earned ? "border-gm-gold-edge bg-gm-night" : "border-gm-line bg-gm-void opacity-75"
                            }`}>
                            <span
                                className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full ${
                                    earned ? "bg-gm-gold text-gm-void" : "bg-gm-deep text-gm-ink-dim"
                                }`}
                                aria-hidden="true">
                                {earned ? <Star className="h-5 w-5" /> : <Lock className="h-4 w-4" />}
                            </span>
                            <div className="min-w-0">
                                <h2 className="text-gm-ink text-sm font-bold">{pick(achievement.title)}</h2>
                                <p className="text-gm-ink-soft mt-0.5 text-sm">{pick(achievement.description)}</p>
                                <p className="sr-only">{earned ? t("achievements.earned") : t("achievements.locked")}</p>
                            </div>
                        </li>
                    ))}
                </ul>

                <h2 className="font-display text-gm-ink mt-8 flex items-center gap-2 text-xl">
                    <Award className="text-gm-gold h-5 w-5" aria-hidden="true" />
                    {t("achievements.certificates")}
                </h2>
                {earnedCertificates.length > 0 ? (
                    <ul className="mt-3 grid gap-2">
                        {earnedCertificates.map(certificate => {
                            const course = pythonApp.findCourse(certificate.course)!;
                            return (
                                <li key={certificate.course}>
                                    <Link
                                        href="/exam/"
                                        className="gm-panel text-gm-ink hover:text-gm-cyan focus-visible:outline-gm-cyan flex items-center gap-3 p-3 text-sm font-semibold focus-visible:outline-3">
                                        <Award className="text-gm-gold h-5 w-5 shrink-0" aria-hidden="true" />
                                        {localize(course.title, language)}
                                        <span className="text-gm-ink-dim ms-auto text-xs">{certificate.examPercent === null ? "" : percentText(certificate.examPercent, language)}</span>
                                    </Link>
                                </li>
                            );
                        })}
                    </ul>
                ) : (
                    <p className="text-gm-ink-dim mt-2 text-sm">{t("achievements.noCertificates")}</p>
                )}
            </section>
        </PageLayout>
    );
}
