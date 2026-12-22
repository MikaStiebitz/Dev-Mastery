"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ArrowRight, Check, Github, Lock, Play } from "lucide-react";
import { ProBadge, ProCourseNote, proPageHref, useProAccess } from "@mastery/account/Pro";
import { useOptionalAccountServices } from "@mastery/account/services";
import { useShopOpen } from "@mastery/account/shopOpen";

import { ChatText } from "~/components/simulation/ChatText";
import { PageLayout } from "~/components/layout/PageLayout";
import { LESSONS } from "~/github/lessons";
import { GITHUB_PROGRESS_EVENT, loadCourseProgress, type CourseProgress } from "~/github/progress";
import { cn } from "~/lib/utils";
import { useGhT } from "./useGhT";

/** The free lessons come first, so the numbers run on from one section to the next. */
const PARTS = ["start", "github", "actions"] as const;

/** The course's front page: what it teaches, how far you are, and the twelve lessons. */
export function CourseOverview() {
    const { tg } = useGhT();
    const [progress, setProgress] = useState<CourseProgress>({});
    const { pro } = useProAccess();
    const shop = useShopOpen();
    const services = useOptionalAccountServices();
    const [proHref, setProHref] = useState("https://devmastery.org/pro");
    useEffect(() => setProHref(proPageHref(window.location.pathname)), []);
    const [mounted, setMounted] = useState(false);

    useEffect(() => {
        setMounted(true);
        const read = () => setProgress(loadCourseProgress());
        read();
        window.addEventListener(GITHUB_PROGRESS_EVENT, read);
        window.addEventListener("storage", read);
        return () => {
            window.removeEventListener(GITHUB_PROGRESS_EVENT, read);
            window.removeEventListener("storage", read);
        };
    }, []);

    const solved = LESSONS.filter(l => progress[l.id]).length;
    const nextUp = LESSONS.find(l => !progress[l.id]) ?? LESSONS[0]!;
    const locked = mounted && shop.open === true && !pro;

    return (
        <PageLayout>
            <div className="container mx-auto max-w-5xl px-4 py-10 sm:py-14">
                <header className="space-y-4">
                    <p className="text-gm-grape-hi flex items-center gap-2 text-sm font-semibold">
                        <Github className="h-5 w-5" aria-hidden="true" />
                        GitHub
                    </p>
                    <h1 className="font-display text-gm-ink text-[clamp(2rem,6vw,3.5rem)] leading-[1.05] [overflow-wrap:anywhere]">
                        {tg("gh.ui.title")}
                    </h1>
                    <p className="text-gm-ink-soft max-w-2xl text-lg leading-relaxed">{tg("gh.ui.subtitle")}</p>
                    <p className="text-gm-ink-dim text-sm">{tg("gh.ui.note")}</p>
                    <div className="flex flex-wrap items-center gap-x-5 gap-y-3 pt-1">
                        <Link href={`/github/${nextUp.id}`} className="btn-arcade btn-arcade-lime">
                            <Play className="h-4 w-4 fill-current" aria-hidden="true" />
                            {tg(solved > 0 ? "gh.ui.continue" : "gh.ui.start")}
                        </Link>
                        <span className="text-gm-ink-soft text-sm tabular-nums">
                            {tg("gh.ui.progress", { done: String(solved), total: String(LESSONS.length) })}
                        </span>
                    </div>
                    <ProCourseNote freeLevels={LESSONS.filter(l => l.free).length} />
                    {locked && services && (
                        <Link href={proHref} className="text-gm-gold text-sm font-semibold underline">
                            {services.t("proSeeOffer")}
                        </Link>
                    )}
                </header>

                {PARTS.map(part => (
                    <section key={part} className="mt-10" aria-labelledby={`gh-part-${part}`}>
                        <h2 id={`gh-part-${part}`} className="font-display text-gm-ink text-2xl">
                            {tg(`gh.ui.part.${part}`)}
                        </h2>
                        <ol className="mt-4 grid gap-3 sm:grid-cols-2">
                            {LESSONS.filter(l => (l.free ? "start" : l.part) === part).map(lesson => {
                                const number = LESSONS.indexOf(lesson) + 1;
                                const done = Boolean(progress[lesson.id]);
                                return (
                                    <li key={lesson.id}>
                                        <Link
                                            href={`/github/${lesson.id}`}
                                            className="gm-panel group focus-visible:outline-gm-cyan flex h-full gap-3 p-4 transition-transform hover:-translate-y-0.5 focus-visible:outline-3 focus-visible:outline-offset-2 motion-reduce:transform-none">
                                            <span
                                                className={cn(
                                                    "flex h-10 w-10 shrink-0 items-center justify-center rounded-full border-2 text-sm font-bold tabular-nums",
                                                    done
                                                        ? "border-gm-lime-edge bg-gm-lime text-gm-void"
                                                        : "border-gm-line text-gm-ink",
                                                )}>
                                                {done ? (
                                                    <>
                                                        <Check className="h-5 w-5" strokeWidth={3} aria-hidden="true" />
                                                        <span className="sr-only">{tg("gh.ui.solved")}</span>
                                                    </>
                                                ) : (
                                                    number
                                                )}
                                            </span>
                                            <span className="min-w-0 flex-1 space-y-1">
                                                <span className="flex flex-wrap items-center gap-2">
                                                    <span className="text-gm-ink font-semibold">
                                                        {tg(`gh.${lesson.id}.title`)}
                                                    </span>
                                                    {lesson.free ? (
                                                        <span className="gm-chip border-gm-lime-edge text-gm-lime">
                                                            {tg("gh.ui.free")}
                                                        </span>
                                                    ) : (
                                                        <ProBadge />
                                                    )}
                                                </span>
                                                <span className="text-gm-ink-dim line-clamp-3 text-sm leading-relaxed">
                                                    <ChatText text={tg(`gh.${lesson.id}.story`)} />
                                                </span>
                                            </span>
                                            {locked && !lesson.free ? (
                                                <Lock className="text-gm-ink-dim h-4 w-4 shrink-0" aria-hidden="true" />
                                            ) : (
                                                <ArrowRight
                                                    className="text-gm-ink-dim h-4 w-4 shrink-0 rtl:rotate-180"
                                                    aria-hidden="true"
                                                />
                                            )}
                                        </Link>
                                    </li>
                                );
                            })}
                        </ol>
                    </section>
                ))}
            </div>
        </PageLayout>
    );
}
