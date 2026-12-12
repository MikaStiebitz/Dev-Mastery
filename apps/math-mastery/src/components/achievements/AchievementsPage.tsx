"use client";

import { achievementStates, certificates, summarize } from "@mastery/app";
import { Award, Lock, Trophy } from "lucide-react";
import Link from "next/link";

import { mathApp } from "~/app.config";
import { useI18n } from "~/contexts/LanguageContext";
import { examPath } from "~/content/courses";
import { useHydrated, useProgress } from "~/lib/progress";

export function AchievementsPage() {
    const { t, pick } = useI18n();
    const progress = useProgress();
    const hydrated = useHydrated();
    const shown = hydrated ? progress : { version: 1 as const, levels: {} };
    const states = achievementStates(mathApp, shown);
    const earned = states.filter(state => state.earned).length;
    const summary = summarize(mathApp, shown);
    const owned = certificates(mathApp, shown);

    return (
        <div className="mx-auto flex max-w-3xl flex-col gap-8">
            <header className="flex flex-col gap-2">
                <h1 className="font-display text-gm-ink text-2xl sm:text-3xl">{t("achievements.title")}</h1>
                <p className="text-gm-ink-soft">
                    {t("achievements.summary", {
                        earned,
                        total: states.length,
                        levels: summary.done,
                        stars: summary.stars,
                    })}
                </p>
            </header>
            <ul className="grid gap-3 sm:grid-cols-2">
                {states.map(({ achievement, earned: isEarned }) => (
                    <li
                        key={achievement.id}
                        className={`flex items-start gap-3 rounded-[0.85rem] border-2 p-4 ${
                            isEarned ? "border-gm-gold-edge bg-gm-gold/10" : "border-gm-line bg-gm-night opacity-80"
                        }`}>
                        {isEarned ? (
                            <Trophy
                                className="text-gm-gold mt-0.5 h-5 w-5 shrink-0"
                                aria-label={t("achievements.earned")}
                            />
                        ) : (
                            <Lock
                                className="text-gm-ink-dim mt-0.5 h-5 w-5 shrink-0"
                                aria-label={t("achievements.locked")}
                            />
                        )}
                        <div>
                            <p className="text-gm-ink font-semibold">{pick(achievement.title)}</p>
                            <p className="text-gm-ink-soft text-sm">{pick(achievement.description)}</p>
                        </div>
                    </li>
                ))}
            </ul>
            <section aria-labelledby="certs-heading" className="flex flex-col gap-3">
                <h2 id="certs-heading" className="font-display text-gm-ink text-xl">
                    {t("achievements.certificates")}
                </h2>
                {owned.length === 0 ? (
                    <p className="text-gm-ink-soft text-sm">{t("achievements.noCertificates")}</p>
                ) : (
                    <ul className="flex flex-col gap-2">
                        {owned.map(certificate => {
                            const course = mathApp.findCourse(certificate.course);
                            if (!course) return null;
                            return (
                                <li key={certificate.course}>
                                    <Link
                                        href={examPath(certificate.course)}
                                        className="border-gm-gold-edge bg-gm-gold/10 hover:bg-gm-gold/15 focus-visible:outline-gm-cyan flex items-center gap-3 rounded-[0.85rem] border-2 p-4 focus-visible:outline-3 focus-visible:outline-offset-2">
                                        <Award className="text-gm-gold h-5 w-5" aria-hidden="true" />
                                        <span className="text-gm-ink font-semibold">{pick(course.title)}</span>
                                        <span className="text-gm-ink-dim ms-auto text-sm">
                                            {t("achievements.openCertificate")}
                                        </span>
                                    </Link>
                                </li>
                            );
                        })}
                    </ul>
                )}
            </section>
        </div>
    );
}
