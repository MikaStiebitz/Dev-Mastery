"use client";

import { continueLevel, isCourseUnlocked, isFresh, summarize } from "@mastery/app";
import { PlacementCard } from "@mastery/app/PlacementCard";
import { QuizDialogButton } from "@mastery/app/PlacementQuiz";
import { StillWorthIt } from "@mastery/app/StillWorthIt";
import { useAppProgress } from "@mastery/app/store";
import { L } from "@mastery/i18n/text";
import { ArrowRight, Layers, Swords, WifiOff } from "lucide-react";
import Link from "next/link";

import { frontendApp, LEVEL_COUNT } from "~/app.config";
import { useI18n } from "~/contexts/LanguageContext";
import { levelPath } from "~/lib/levels";
import { progressStore, useHydrated } from "~/lib/progress";

import { PageLayout } from "../layout/PageLayout";
import { CourseMap } from "./CourseMap";

const HERO_CSS = [
    { text: ".card {", tone: "ink" },
    { text: "  display: grid;", tone: "ink" },
    { text: "  gap: 1rem;", tone: "ink" },
    { text: "  padding: clamp(1rem, 4vw, 2rem);", tone: "gold" },
    { text: "  border-radius: 1rem;", tone: "ink" },
    { text: "}", tone: "ink" },
] as const;
const HERO_COMMENT = L("now it fits every screen", "jetzt passt es auf jeden Bildschirm", "a comment in a CSS snippet");

export function Home() {
    const { t, language, pick } = useI18n();
    const progress = useAppProgress(progressStore);
    const hydrated = useHydrated();
    const fresh = hydrated && isFresh(progress);
    const next = hydrated ? continueLevel(frontendApp, progress) : null;
    const total = summarize(frontendApp, progress);

    const features = [
        { icon: Layers, title: t("home.feature.live.title"), text: t("home.feature.live.text") },
        { icon: Swords, title: t("home.feature.battles.title"), text: t("home.feature.battles.text") },
        { icon: WifiOff, title: t("home.feature.local.title"), text: t("home.feature.local.text") },
    ];

    return (
        <PageLayout>
            <section className="container mx-auto grid gap-8 px-4 pt-10 pb-8 sm:pt-14 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,0.9fr)] lg:items-center lg:gap-12">
                <div>
                    <p className="text-gm-cyan text-xs font-bold tracking-widest uppercase">{t("home.eyebrow")}</p>
                    <h1 className="font-display text-gm-ink mt-2 text-[clamp(2.25rem,6vw,4rem)] leading-[1.02]">
                        {t("home.title")}
                    </h1>
                    <p className="text-gm-ink-soft mt-4 max-w-xl text-base leading-relaxed sm:text-lg">
                        {t("home.lead", { count: LEVEL_COUNT })}
                    </p>
                    <div className="mt-6 flex flex-wrap items-center gap-3">
                        {next ? (
                            <Link href={levelPath(next.level.id)} className="btn-arcade btn-arcade-lime">
                                {total.done > 0 ? t("home.continue") : t("home.start")}
                                <ArrowRight className="h-4 w-4 rtl:rotate-180" aria-hidden="true" />
                            </Link>
                        ) : hydrated ? (
                            <Link href="/achievements/" className="btn-arcade btn-arcade-lime">
                                {t("home.allDone")}
                            </Link>
                        ) : (
                            <Link
                                href={levelPath(frontendApp.levels[0]!.level.id)}
                                className="btn-arcade btn-arcade-lime">
                                {t("home.start")}
                                <ArrowRight className="h-4 w-4 rtl:rotate-180" aria-hidden="true" />
                            </Link>
                        )}
                        <Link href="/playground/" className="btn-arcade btn-arcade-night">
                            {t("nav.playground")}
                        </Link>
                    </div>
                    {hydrated && total.done > 0 && next && (
                        <p className="text-gm-ink-dim mt-3 text-sm">
                            {t("home.progress", {
                                done: total.done,
                                total: total.total,
                                title: pick(next.level.title),
                            })}
                        </p>
                    )}
                </div>

                <figure className="gm-panel overflow-hidden" aria-label={t("home.heroCaption")}>
                    <div
                        className="border-gm-line bg-gm-night flex items-center gap-1.5 border-b-2 px-3 py-2"
                        aria-hidden="true">
                        <span className="bg-gm-coral h-2.5 w-2.5 rounded-full" />
                        <span className="bg-gm-gold h-2.5 w-2.5 rounded-full" />
                        <span className="bg-gm-lime h-2.5 w-2.5 rounded-full" />
                        <span className="text-gm-ink-dim ms-2 [font-family:var(--font-code)] text-xs">style.css</span>
                    </div>
                    <pre className="bg-gm-void overflow-x-auto p-4 [font-family:var(--font-code)] text-sm leading-relaxed sm:text-base">
                        {HERO_CSS.map((line, index) => (
                            <span
                                key={index}
                                className={`block min-h-[1.6em] ${
                                    line.tone === "gold" ? "text-gm-gold" : "text-gm-ink"
                                }`}>
                                {line.text}
                            </span>
                        ))}
                        <span className="text-gm-ink-dim block min-h-[1.6em] italic">
                            {"/* "}
                            <bdi>{pick(HERO_COMMENT)}</bdi>
                            {" */"}
                        </span>
                    </pre>
                </figure>
            </section>

            <StillWorthIt app="frontend" language={language} href="#courses" className="container mx-auto px-4 pb-6" />

            {fresh && (
                <section className="container mx-auto px-4 pb-6">
                    <PlacementCard store={progressStore} language={language} levelHref={levelPath} Link={Link} />
                </section>
            )}
            <div className="container mx-auto px-4 pb-6">
                <QuizDialogButton store={progressStore} language={language} levelHref={levelPath} Link={Link} />
            </div>

            <section id="courses" className="container mx-auto scroll-mt-24 px-4 py-8" aria-labelledby="courses-title">
                <h2 id="courses-title" className="font-display text-gm-ink text-2xl sm:text-3xl">
                    {t("home.courses")}
                </h2>
                <p className="text-gm-ink-soft mt-1 max-w-2xl text-sm">{t("home.coursesLead")}</p>
                <CourseMap isUnlocked={course => !hydrated || isCourseUnlocked(frontendApp, progress, course)} />
            </section>

            <section className="container mx-auto grid gap-4 px-4 py-8 sm:grid-cols-3" aria-label={t("home.features")}>
                {features.map(({ icon: Icon, title, text }) => (
                    <div key={title} className="gm-panel p-4">
                        <Icon className="text-gm-cyan h-6 w-6" aria-hidden="true" />
                        <h3 className="font-display text-gm-ink mt-2 text-lg">{title}</h3>
                        <p className="text-gm-ink-soft mt-1 text-sm leading-relaxed">{text}</p>
                    </div>
                ))}
            </section>
        </PageLayout>
    );
}
