"use client";

import { StillWorthIt } from "@mastery/app/StillWorthIt";
import { continueLevel, summarize } from "@mastery/app/progress";
import { PlacementCard } from "@mastery/app/PlacementCard";
import { QuizDialogButton } from "@mastery/app/PlacementQuiz";
import { ArrowRight, Cpu, FolderTree, WifiOff } from "lucide-react";
import Link from "next/link";

import { terminalApp } from "~/app.config";
import { PageLayout } from "~/components/layout/PageLayout";
import { wholeOptions } from "~/components/RichText";
import { useI18n } from "~/contexts/LanguageContext";
import { levelPath } from "~/lib/levelPaths";
import { progressStore, useProgress } from "~/lib/progress";

import { CourseMap } from "./CourseMap";

const DEMO: readonly { kind: "cmd" | "out"; text: string }[] = [
    { kind: "cmd", text: "grep -rn TODO projects | sort | head -n 3" },
    { kind: "out", text: "projects/app/README.md:2:TODO: docs" },
    { kind: "out", text: "projects/app/main.py:2:# TODO fix" },
    { kind: "cmd", text: "ls -l | awk '{ s += $5 } END { print s }'" },
    { kind: "out", text: "4096" },
    { kind: "cmd", text: "find . -name '*.py' -exec wc -l {} \\;" },
    { kind: "out", text: "2 ./projects/app/main.py" },
];

export function Home() {
    const { t, pick, language } = useI18n();
    const progress = useProgress();
    const stats = summarize(terminalApp, progress);
    const next = continueLevel(terminalApp, progress);
    const started = stats.done > 0;
    const firstLevel = terminalApp.courseLevels(terminalApp.courses[0]!)[0];
    const target = next ?? firstLevel;

    return (
        <PageLayout>
            <section className="container mx-auto grid gap-8 px-4 pt-10 pb-6 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)] lg:items-center lg:pt-16">
                <div>
                    <p className="text-gm-cyan mb-3 text-sm font-bold tracking-wide uppercase">{t("home.eyebrow")}</p>
                    <h1 className="font-display text-gm-ink text-4xl leading-tight sm:text-5xl">{t("home.title")}</h1>
                    <p className="text-gm-ink-soft mt-4 max-w-xl text-lg leading-relaxed">{t("home.subtitle")}</p>
                    <div className="mt-6 flex flex-wrap items-center gap-3">
                        {target ? (
                            <Link href={levelPath(target.level.id)} className="btn-arcade btn-arcade-lime">
                                {started && next ? t("home.continue", { title: pick(next.level.title) }) : t("home.start")}
                                <ArrowRight className="h-4 w-4 rtl:rotate-180" aria-hidden="true" />
                            </Link>
                        ) : null}
                        <Link href="/playground/" className="btn-arcade btn-arcade-night">
                            {t("home.playground")}
                        </Link>
                    </div>
                    {started ? <p className="text-gm-ink-dim mt-4 text-sm">{t("home.progress", { done: stats.done, total: stats.total, stars: stats.stars })}</p> : null}
                </div>
                <figure dir="ltr" className="crt gm-inset overflow-hidden rounded-[1.1rem]" aria-label={t("home.demo.title")}>
                    <figcaption className="border-gm-line text-gm-ink-dim flex items-center gap-2 border-b px-4 py-2 text-xs font-bold tracking-wide uppercase">
                        <span className="bg-gm-coral h-2.5 w-2.5 rounded-full" aria-hidden="true" />
                        <span className="bg-gm-gold h-2.5 w-2.5 rounded-full" aria-hidden="true" />
                        <span className="bg-gm-lime h-2.5 w-2.5 rounded-full" aria-hidden="true" />
                        <span className="ms-2">user@mastery: ~</span>
                    </figcaption>
                    <pre className="p-4 [font-family:var(--font-code)] text-[0.8125rem] leading-6 [overflow-wrap:anywhere] whitespace-pre-wrap" aria-hidden="true">
                        {DEMO.map((line, index) =>
                            line.kind === "cmd" ? (
                                <div key={index}>
                                    <span className="text-gm-lime">user@mastery</span>
                                    <span className="text-gm-ink-dim">:</span>
                                    <span className="text-gm-grape-hi">~</span>
                                    <span className="text-gm-ink-dim">$ </span>
                                    <span className="text-gm-ink">{wholeOptions(line.text)}</span>
                                </div>
                            ) : (
                                <div key={index} className="text-gm-ink-soft">
                                    {line.text}
                                </div>
                            ),
                        )}
                    </pre>
                </figure>
            </section>

            <StillWorthIt
                app="terminal"
                language={language}
                href="#courses"
                className="container mx-auto px-4 pt-2 pb-8"
            />

            <div className="container mx-auto px-4">
                <PlacementCard store={progressStore} language={language} levelHref={levelPath} Link={Link} />
                <QuizDialogButton store={progressStore} language={language} levelHref={levelPath} Link={Link} className="mt-4" />
            </div>

            <CourseMap />

            <section className="container mx-auto px-4 pb-16" aria-labelledby="features-title">
                <h2 id="features-title" className="font-display text-gm-ink mb-5 text-2xl">
                    {t("home.features.title")}
                </h2>
                <div className="grid gap-4 md:grid-cols-3">
                    {(
                        [
                            [FolderTree, "home.feature.sim.title", "home.feature.sim.body"],
                            [Cpu, "home.feature.check.title", "home.feature.check.body"],
                            [WifiOff, "home.feature.local.title", "home.feature.local.body"],
                        ] as const
                    ).map(([Icon, title, body]) => (
                        <div key={title} className="gm-panel p-5">
                            <Icon className="text-gm-cyan mb-3 h-6 w-6" aria-hidden="true" />
                            <h3 className="text-gm-ink mb-1 font-semibold">{t(title)}</h3>
                            <p className="text-gm-ink-soft text-sm leading-relaxed">{t(body)}</p>
                        </div>
                    ))}
                </div>
            </section>
        </PageLayout>
    );
}
