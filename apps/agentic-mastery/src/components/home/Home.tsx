"use client";

import { PlacementCard } from "@mastery/app/PlacementCard";
import { QuizDialogButton } from "@mastery/app/PlacementQuiz";
import { StillWorthIt } from "@mastery/app/StillWorthIt";
import { continueLevel, summarize } from "@mastery/app/progress";
import { useAppProgress } from "@mastery/app/store";
import { textDirection } from "@mastery/i18n/languages";
import { ArrowRight, Blocks, GitCompareArrows, LibraryBig, PencilLine, Play, ShieldAlert } from "lucide-react";
import Link from "next/link";

import { agenticApp } from "~/app.config";
import { PageLayout } from "~/components/layout/PageLayout";
import { NewsTeaser } from "~/components/news/NewsTeaser";
import { COURSES, levelPath } from "~/content";
import { useI18n } from "~/contexts/LanguageContext";
import { isCourseComplete } from "@mastery/app/progress";
import { outOf } from "@mastery/i18n/numbers";
import { progressStore, useHydrated } from "~/lib/progress";

import { CourseMap } from "./CourseMap";

/** A static agent session in the hero: what the course is about, in one glance. */
function SessionPanel() {
    const { t, language } = useI18n();
    // The window and its commands run left to right, what is said in it runs like the language
    const spoken = textDirection(language);
    return (
        <div className="gm-panel overflow-hidden" aria-hidden="true" dir="ltr">
            <div className="border-gm-line bg-gm-deep flex items-center gap-2 border-b-2 px-4 py-2.5">
                <span className="bg-gm-coral h-2.5 w-2.5 rounded-full" />
                <span className="bg-gm-gold h-2.5 w-2.5 rounded-full" />
                <span className="bg-gm-lime h-2.5 w-2.5 rounded-full" />
                <span className="text-gm-ink-dim ms-2 font-[family-name:var(--font-code)] text-xs">
                    {t("home.session.title")}
                </span>
            </div>
            <div
                dir="ltr"
                className="grid gap-3 p-4 font-[family-name:var(--font-code)] text-[0.8rem] leading-relaxed sm:text-sm">
                <p dir={spoken}>
                    <span className="text-gm-grape-hi">{t("home.session.you")}</span>
                    <span className="text-gm-ink-dim"> › </span>
                    <span className="text-gm-ink">{t("home.session.task")}</span>
                </p>
                <p dir={spoken}>
                    <span className="text-gm-cyan">{t("home.session.agent")}</span>
                    <span className="text-gm-ink-dim"> › </span>
                    <span className="text-gm-ink-soft">{t("home.session.plan")}</span>
                </p>
                <p className="border-gm-lime-edge bg-gm-void rounded-lg border-2 px-3 py-2">
                    <span className="text-gm-lime" dir="auto">
                        ✓ {t("home.session.approved")}
                    </span>
                    <span className="text-gm-ink-dim"> · </span>
                    <span className="text-gm-ink">npm test -- login</span>
                </p>
                <p className="border-gm-coral-edge bg-gm-void rounded-lg border-2 px-3 py-2">
                    <span className="text-gm-coral" dir="auto">
                        ⚠ {t("home.session.needsYou")}
                    </span>
                    <span className="text-gm-ink-dim"> · </span>
                    <span className="text-gm-ink">git push --force origin main</span>
                </p>
                <p className="text-gm-ink-dim" dir={spoken}>
                    <span className="text-gm-cyan">▌</span> {t("home.session.decide")}
                </p>
            </div>
        </div>
    );
}

export function Home() {
    const { t, pick, language } = useI18n();
    const progress = useAppProgress(progressStore);
    const hydrated = useHydrated();
    const stats = summarize(agenticApp, progress);
    const next = continueLevel(agenticApp, progress);
    const started = hydrated && stats.done > 0;
    const first = COURSES[0]!.levels[0]!;
    const nextContent = next ? COURSES.flatMap(c => c.levels).find(level => level.id === next.level.id) : undefined;
    const href = levelPath(started && next ? next.level.id : first.id);
    const coursesDone = hydrated
        ? agenticApp.courses.filter(course => isCourseComplete(agenticApp, progress, course)).length
        : 0;

    const number = (value: number) => value.toLocaleString(language);

    const features = [
        { icon: PencilLine, title: t("home.practice.rewrite.title"), text: t("home.practice.rewrite.text") },
        { icon: Blocks, title: t("home.practice.builder.title"), text: t("home.practice.builder.text") },
        { icon: ShieldAlert, title: t("home.practice.spot.title"), text: t("home.practice.spot.text") },
        { icon: GitCompareArrows, title: t("home.practice.drills.title"), text: t("home.practice.drills.text") },
    ];

    return (
        <PageLayout>
            <div className="overflow-x-clip">
                <section className="relative isolate overflow-hidden">
                    <div
                        className="pointer-events-none absolute inset-0 -z-10 [background-image:radial-gradient(var(--color-gm-deep)_1.5px,transparent_1.6px)] [background-size:22px_22px] opacity-70"
                        aria-hidden="true"
                    />
                    <div className="container mx-auto grid items-center gap-12 px-4 pt-12 pb-20 sm:pt-16 lg:grid-cols-[1.05fr_0.95fr] lg:gap-10 lg:pb-24">
                        <div className="max-w-[40rem] text-center lg:text-start">
                            <p className="text-gm-cyan mb-4 text-sm font-bold tracking-widest uppercase">
                                {t("home.kicker")}
                            </p>
                            <h1 className="font-display text-gm-ink text-[clamp(2.4rem,6vw,4.75rem)] leading-[1] tracking-[0.01em] [text-wrap:balance] break-words">
                                {t("home.title")}
                                <span className="mt-[0.18em] block">
                                    <span className="bg-gm-cyan text-gm-void inline-block -rotate-2 rounded-[0.3em] px-[0.28em] pt-[0.14em] pb-[0.04em]">
                                        {t("home.titleAccent")}
                                    </span>
                                </span>
                            </h1>
                            <p className="text-gm-ink-soft mx-auto mt-6 max-w-xl text-lg leading-relaxed lg:mx-0">
                                {t("home.subtitle")}
                            </p>
                            <div className="mt-8 flex flex-col items-center gap-4 lg:items-start">
                                <Link
                                    href={href}
                                    className="btn-arcade btn-arcade-lime group min-h-[3.5rem] px-7 text-lg">
                                    <Play className="h-5 w-5 fill-current" aria-hidden="true" />
                                    {started ? t("home.continue") : t("home.start")}
                                    <ArrowRight
                                        className="h-5 w-5 transition-transform group-hover:translate-x-1 motion-reduce:transition-none rtl:rotate-180 rtl:group-hover:-translate-x-1"
                                        aria-hidden="true"
                                    />
                                </Link>
                                {started && nextContent && (
                                    <p className="text-gm-ink-dim text-sm">
                                        {t("home.upNext", { level: pick(nextContent.title) })}
                                    </p>
                                )}
                            </div>
                            <dl className="mt-10 flex justify-center gap-8 lg:justify-start">
                                {[
                                    [t("home.stat.levels"), outOf(hydrated ? stats.done : 0, stats.total, language)],
                                    [t("home.stat.stars"), number(hydrated ? stats.stars : 0)],
                                    [t("home.stat.courses"), outOf(coursesDone, COURSES.length, language)],
                                ].map(([label, value]) => (
                                    <div key={label}>
                                        <dd className="font-display text-gm-gold text-2xl tabular-nums">{value}</dd>
                                        <dt className="text-gm-ink-dim text-xs font-semibold">{label}</dt>
                                    </div>
                                ))}
                            </dl>
                        </div>
                        <SessionPanel />
                    </div>
                </section>

                <StillWorthIt
                    app="agentic"
                    language={language}
                    href="#course"
                    className="container mx-auto px-4 pb-16 lg:pb-20"
                />

                <section
                    id="course"
                    className="bg-gm-grape relative scroll-mt-16 py-20 [clip-path:polygon(0_2vw,100%_0,100%_calc(100%-2vw),0_100%)] sm:py-28">
                    <div
                        className="pointer-events-none absolute inset-0 [background-image:linear-gradient(var(--color-gm-grape-edge)_1px,transparent_1px),linear-gradient(90deg,var(--color-gm-grape-edge)_1px,transparent_1px)] [background-size:40px_40px] opacity-45"
                        aria-hidden="true"
                    />
                    <div className="relative container mx-auto px-4">
                        <h2 className="font-display text-gm-ink max-w-3xl text-[clamp(1.7rem,4.2vw,3.2rem)] leading-[1.04] [text-wrap:balance]">
                            {t("home.pathTitle")}
                        </h2>
                        <p className="text-gm-ink mt-4 max-w-2xl leading-relaxed">{t("home.pathIntro")}</p>
                        <PlacementCard
                            store={progressStore}
                            language={language}
                            levelHref={levelPath}
                            Link={Link}
                            className="mt-8 max-w-3xl"
                        />
                        <QuizDialogButton
                            store={progressStore}
                            language={language}
                            levelHref={levelPath}
                            Link={Link}
                            className="mt-4"
                        />
                        <CourseMap />
                    </div>
                </section>

                <section className="container mx-auto px-4 pt-20 sm:pt-24">
                    <div className="gm-panel flex flex-col gap-5 p-6 sm:flex-row sm:items-center sm:p-8">
                        <span className="border-gm-gold-edge bg-gm-gold text-gm-void flex h-12 w-12 shrink-0 items-center justify-center rounded-[0.8rem] border-2">
                            <LibraryBig className="h-6 w-6" aria-hidden="true" />
                        </span>
                        <div className="flex-1">
                            <h2 className="font-display text-gm-ink text-[clamp(1.4rem,3vw,2rem)] leading-tight">
                                {t("home.directory.title")}
                            </h2>
                            <p className="text-gm-ink-soft mt-2 max-w-2xl leading-relaxed">
                                {t("home.directory.text")}
                            </p>
                        </div>
                        <Link
                            href="/directory/"
                            className="btn-arcade btn-arcade-night shrink-0 self-start sm:self-center">
                            {t("home.directory.button")}
                            <ArrowRight className="h-4 w-4 rtl:rotate-180" aria-hidden="true" />
                        </Link>
                    </div>
                </section>

                <NewsTeaser />

                <section className="container mx-auto px-4 py-20 sm:py-24">
                    <h2 className="font-display text-gm-ink max-w-3xl text-[clamp(1.6rem,3.6vw,2.8rem)] leading-[1.05] [text-wrap:balance]">
                        {t("home.practice.title")}
                    </h2>
                    <ul className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                        {features.map(({ icon: Icon, title, text }) => (
                            <li key={title} className="gm-panel p-5">
                                <span className="border-gm-cyan-edge bg-gm-cyan text-gm-void flex h-10 w-10 items-center justify-center rounded-[0.7rem] border-2">
                                    <Icon className="h-5 w-5" aria-hidden="true" />
                                </span>
                                <h3 className="text-gm-ink mt-4 text-lg font-bold">{title}</h3>
                                <p className="text-gm-ink-soft mt-2 text-sm leading-relaxed">{text}</p>
                            </li>
                        ))}
                    </ul>
                </section>

                <section className="border-gm-line bg-gm-night border-t-2 py-20 sm:py-28">
                    <div className="container mx-auto flex flex-col items-center px-4 text-center">
                        <h2 className="font-display text-gm-ink max-w-3xl text-[clamp(1.7rem,5vw,3.4rem)] leading-[1.02] [text-wrap:balance]">
                            {t("home.cta.title")}
                        </h2>
                        <Link href={href} className="btn-arcade btn-arcade-lime mt-9 min-h-[3.5rem] px-8 text-lg">
                            <Play className="h-5 w-5 fill-current" aria-hidden="true" />
                            {started ? t("home.continue") : t("home.cta.button")}
                        </Link>
                    </div>
                </section>
            </div>
        </PageLayout>
    );
}
