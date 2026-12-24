"use client";

import { achievementStates } from "@mastery/app/achievements";
import { certificates } from "@mastery/app/certificate";
import { summarize } from "@mastery/app/progress";
import { useAppProgress } from "@mastery/app/store";
import { Award, Lock, Trophy } from "lucide-react";
import Link from "next/link";
import { useState } from "react";

import { roboticsApp } from "~/app.config";
import { PageLayout } from "~/components/layout/PageLayout";
import { ShareProgressButton } from "~/components/share/ShareButtons";
import { findCourseContent } from "~/content";
import { useI18n } from "~/contexts/LanguageContext";
import { progressStore, useHydrated } from "~/lib/progress";

export function AchievementsPage() {
    const { t, pick, language } = useI18n();
    const progress = useAppProgress(progressStore);
    const hydrated = useHydrated();
    const [notice, setNotice] = useState("");

    const states = hydrated ? achievementStates(roboticsApp, progress) : [];
    const earned = states.filter(state => state.earned).length;
    const owned = hydrated ? certificates(roboticsApp, progress) : [];
    const totals = summarize(roboticsApp, progress);

    const reset = () => {
        if (!window.confirm(t("achievements.resetConfirm"))) return;
        progressStore.reset();
        setNotice(t("achievements.resetDone"));
    };

    /** In the digits of the language, like the numbers inside sentences. */
    const number = (value: number) => value.toLocaleString(language, { useGrouping: false });

    return (
        <PageLayout>
            <div className="container mx-auto px-4 py-8 sm:py-12">
                <div className="mx-auto max-w-4xl">
                    <h1 className="font-display text-gm-ink text-[clamp(1.8rem,4vw,2.8rem)] leading-[1.05]">
                        {t("achievements.title")}
                    </h1>
                    <p className="text-gm-ink-soft mt-2 max-w-2xl">{t("achievements.subtitle")}</p>

                    <section className="gm-panel mt-6 p-5" aria-labelledby="stats-heading">
                        <h2 id="stats-heading" className="font-display text-gm-ink text-lg">
                            {t("achievements.stats")}
                        </h2>
                        <dl className="mt-3 grid grid-cols-2 gap-4 sm:grid-cols-4">
                            {[
                                [t("share.card.levels"), `${number(totals.done)}/${number(totals.total)}`],
                                [t("share.card.stars"), `${number(totals.stars)}/${number(totals.maxStars)}`],
                                [t("share.card.xp"), number(totals.xp)],
                                [
                                    t("achievements.title"),
                                    hydrated ? t("achievements.earned", { count: earned, total: states.length }) : "…",
                                ],
                            ].map(([label, value]) => (
                                <div key={label}>
                                    <dt className="text-gm-ink-dim text-xs font-bold tracking-wide uppercase">
                                        {label}
                                    </dt>
                                    <dd className="font-display text-gm-ink mt-1 text-xl tabular-nums">{value}</dd>
                                </div>
                            ))}
                        </dl>
                        <div className="mt-4">
                            <ShareProgressButton />
                        </div>
                    </section>

                    <section className="mt-8" aria-labelledby="cert-heading">
                        <h2 id="cert-heading" className="font-display text-gm-ink text-xl">
                            {t("achievements.certificates")}
                        </h2>
                        {owned.length === 0 ? (
                            <p className="text-gm-ink-soft mt-2">{t("achievements.noCertificates")}</p>
                        ) : (
                            <ul className="mt-3 grid gap-3 sm:grid-cols-3">
                                {owned.map(certificate => {
                                    const course = findCourseContent(certificate.course);
                                    return (
                                        <li
                                            key={certificate.course}
                                            className="gm-panel flex flex-col items-start gap-3 p-4">
                                            <Award className="text-gm-gold h-6 w-6" aria-hidden="true" />
                                            <p className="font-display text-gm-ink">
                                                {course ? pick(course.title) : certificate.course}
                                            </p>
                                            <Link
                                                href={`/certificate/${certificate.course}/`}
                                                className="btn-arcade btn-arcade-gold btn-arcade-sm">
                                                {t("achievements.view")}
                                            </Link>
                                        </li>
                                    );
                                })}
                            </ul>
                        )}
                    </section>

                    <section className="mt-8" aria-labelledby="ach-heading">
                        <h2 id="ach-heading" className="font-display text-gm-ink text-xl">
                            {hydrated
                                ? t("achievements.earned", { count: earned, total: states.length })
                                : t("achievements.title")}
                        </h2>
                        <ul className="mt-3 grid gap-3 sm:grid-cols-2">
                            {(hydrated
                                ? states
                                : (roboticsApp.achievements ?? []).map(achievement => ({ achievement, earned: false }))
                            ).map(({ achievement, earned: done }) => (
                                <li
                                    key={achievement.id}
                                    className={`gm-panel flex items-start gap-3 p-4 ${done ? "border-gm-lime-edge" : "opacity-70"}`}>
                                    <span
                                        className={`mt-0.5 grid h-9 w-9 shrink-0 place-items-center rounded-full border-2 ${
                                            done
                                                ? "border-gm-lime-edge bg-gm-lime text-gm-void"
                                                : "border-gm-line text-gm-ink-dim"
                                        }`}>
                                        {done ? (
                                            <Trophy className="h-4 w-4" aria-hidden="true" />
                                        ) : (
                                            <Lock className="h-4 w-4" aria-hidden="true" />
                                        )}
                                    </span>
                                    <span>
                                        <span className="text-gm-ink block font-bold">{pick(achievement.title)}</span>
                                        <span className="text-gm-ink-soft block text-sm">
                                            {pick(achievement.description)}
                                        </span>
                                        <span className="sr-only">{done ? "" : t("achievements.locked")}</span>
                                    </span>
                                </li>
                            ))}
                        </ul>
                    </section>

                    <div className="border-gm-line mt-10 border-t-2 pt-6">
                        <button type="button" onClick={reset} className="btn-arcade btn-arcade-night btn-arcade-sm">
                            {t("achievements.reset")}
                        </button>
                        {notice && (
                            <p className="text-gm-ink-soft mt-3 text-sm" role="status">
                                {notice}
                            </p>
                        )}
                    </div>
                </div>
            </div>
        </PageLayout>
    );
}
