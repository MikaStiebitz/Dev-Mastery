"use client";

import { ArrowLeft, ArrowRight, CheckCircle2, FlaskConical, Play, TriangleAlert } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";

import { findLevel, levelCode } from "~/content";
import { findEntry } from "~/lib/errors/entries";
import { ERRORS_PATH, errorPath, practicePath, stagePlayground } from "~/lib/errors/links";
import type { ErrorEntry } from "~/lib/errors/types";

import { PageLayout } from "../layout/PageLayout";
import { RichText } from "../RichText";
import { Sheet } from "../sheet/Sheet";
import { OutcomeText } from "./OutcomeText";
import { useErrorText } from "./useErrorText";

const ISSUES_URL = "https://github.com/MikaStiebitz/Dev-Mastery/issues/new";

/** A script as typed, in the console's type. SQL reads left to right whatever the page direction. */
function Code({ children }: { children: string }) {
    return (
        <pre
            dir="ltr"
            className="bg-gm-void border-gm-line text-gm-ink overflow-x-auto rounded-[8px] border-2 px-4 py-3 [font-family:var(--font-code)] text-sm leading-relaxed [overflow-wrap:anywhere] whitespace-pre-wrap">
            {children}
        </pre>
    );
}

function TryButton({ entry, sql, label }: { entry: ErrorEntry; sql: string; label: string }) {
    const router = useRouter();
    return (
        <button
            type="button"
            onClick={() => {
                stagePlayground(sql, entry.dataset);
                router.push("/playground/");
            }}
            className="btn-arcade btn-arcade-sm btn-arcade-night">
            <Play className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
            {label}
        </button>
    );
}

export function ErrorDetail({ slug }: { slug: string }) {
    const { text, entry: textOf, pick } = useErrorText();
    const entry = findEntry(slug);
    if (!entry) return null;
    const prose = textOf(slug);
    const level = entry.practice && entry.practice !== "playground" ? findLevel(entry.practice) : undefined;

    return (
        <PageLayout>
            <div className="container mx-auto px-4 pt-8 pb-24 sm:pt-12">
                <Link
                    href={ERRORS_PATH}
                    className="text-gm-ink-soft hover:text-gm-cyan focus-visible:outline-gm-cyan inline-flex items-center gap-2 rounded-[0.5rem] text-sm font-semibold focus-visible:outline-3 focus-visible:outline-offset-2">
                    <ArrowLeft className="h-4 w-4 rtl:rotate-180" aria-hidden="true" />
                    {text("finder.detail.back")}
                </Link>

                <article className="mt-6 max-w-[48rem]">
                    <p className="text-gm-ink-dim [font-family:var(--font-code)] text-sm">
                        {text(`finder.cat.${entry.category}` as const)} ·{" "}
                        {entry.kind === "error" ? text("finder.kind.error") : text("finder.kind.silent")}
                    </p>
                    <h1 className="font-display text-gm-ink mt-3 text-[clamp(1.9rem,5vw,3.25rem)] leading-[1.12] [text-wrap:balance] [overflow-wrap:anywhere] sm:[overflow-wrap:normal]">
                        {pick(prose.title)}
                    </h1>
                    <p className="text-gm-ink-soft mt-4 text-lg leading-relaxed text-pretty">
                        <RichText text={pick(prose.summary)} />
                    </p>

                    <div className="mt-8 grid gap-6">
                        <Sheet tab={text("finder.detail.failing")} bodyClassName="grid gap-4 p-4">
                            <Code>{entry.failing}</Code>
                            {/* What SQLite does with it: stops with a message, or runs and returns something. */}
                            {entry.kind === "error" ? (
                                <p
                                    dir="ltr"
                                    className="text-gm-coral flex items-start gap-2 [font-family:var(--font-code)] text-sm [overflow-wrap:anywhere]">
                                    <TriangleAlert className="mt-[0.2em] h-4 w-4 shrink-0" aria-hidden="true" />
                                    <span>
                                        <span className="sr-only">{text("finder.detail.says")}: </span>
                                        <span className="font-bold">{text("finder.detail.prefix")}</span>{" "}
                                        {entry.message}
                                    </span>
                                </p>
                            ) : (
                                entry.bad && (
                                    <p className="text-gm-gold flex items-start gap-2 text-sm">
                                        <TriangleAlert className="mt-[0.2em] h-4 w-4 shrink-0" aria-hidden="true" />
                                        <span className="[font-family:var(--font-code)]">
                                            {text("finder.detail.does")}: <OutcomeText outcome={entry.bad} />
                                        </span>
                                    </p>
                                )
                            )}
                            <div>
                                <TryButton entry={entry} sql={entry.failing} label={text("finder.detail.tryBad")} />
                            </div>
                        </Sheet>

                        <section aria-labelledby="why">
                            <h2 id="why" className="text-gm-ink text-xl font-bold">
                                {text("finder.detail.why")}
                            </h2>
                            <p className="text-gm-ink-soft mt-2 leading-relaxed text-pretty">
                                <RichText text={pick(prose.cause)} />
                            </p>
                        </section>

                        <section aria-labelledby="fix">
                            <h2 id="fix" className="text-gm-ink text-xl font-bold">
                                {text("finder.detail.fix")}
                            </h2>
                            <p className="text-gm-ink-soft mt-2 leading-relaxed text-pretty">
                                <RichText text={pick(prose.fix)} />
                            </p>
                        </section>

                        <Sheet tab={text("finder.detail.fixed")} bodyClassName="grid gap-4 p-4">
                            <Code>{entry.fixed}</Code>
                            {entry.kind === "silent" && entry.good && (
                                <p className="text-gm-lime flex items-start gap-2 text-sm">
                                    <CheckCircle2 className="mt-[0.2em] h-4 w-4 shrink-0" aria-hidden="true" />
                                    <span className="[font-family:var(--font-code)]">
                                        {text("finder.detail.does")}: <OutcomeText outcome={entry.good} />
                                    </span>
                                </p>
                            )}
                            <div>
                                <TryButton entry={entry} sql={entry.fixed} label={text("finder.detail.tryGood")} />
                            </div>
                        </Sheet>

                        {entry.practice && (
                            <section
                                aria-labelledby="practice"
                                className="border-gm-line bg-gm-night rounded-[10px] border-2 p-5">
                                <h2 id="practice" className="text-gm-ink text-xl font-bold">
                                    {text("finder.detail.practice")}
                                </h2>
                                {level ? (
                                    <>
                                        <p className="text-gm-ink-soft mt-2 text-sm">
                                            {text("finder.detail.practiceText")}
                                        </p>
                                        <Link
                                            href={practicePath(level.level.id)}
                                            className="btn-arcade btn-arcade-lime mt-4">
                                            {text("finder.detail.practiceLevel", {
                                                code: levelCode(level),
                                                title: pick(level.level.title),
                                            })}
                                            <ArrowRight className="h-4 w-4 rtl:rotate-180" aria-hidden="true" />
                                        </Link>
                                    </>
                                ) : (
                                    <>
                                        <p className="text-gm-ink-soft mt-2 text-sm">
                                            {text("finder.detail.playgroundText")}
                                        </p>
                                        <Link href="/playground/" className="btn-arcade btn-arcade-night mt-4">
                                            <FlaskConical className="h-4 w-4" aria-hidden="true" />
                                            {text("finder.detail.playground")}
                                        </Link>
                                    </>
                                )}
                            </section>
                        )}

                        {entry.related.length > 0 && (
                            <section aria-labelledby="related">
                                <h2 id="related" className="text-gm-ink text-xl font-bold">
                                    {text("finder.detail.related")}
                                </h2>
                                <ul className="mt-3 flex flex-wrap gap-2">
                                    {entry.related.map(related => (
                                        <li key={related}>
                                            <Link
                                                href={errorPath(related)}
                                                className="border-gm-line bg-gm-night text-gm-ink-soft hover:border-gm-cyan hover:text-gm-ink focus-visible:outline-gm-cyan inline-flex min-h-9 items-center rounded-full border-2 px-3.5 text-sm font-semibold focus-visible:outline-3 focus-visible:outline-offset-2">
                                                {pick(textOf(related).title)}
                                            </Link>
                                        </li>
                                    ))}
                                </ul>
                            </section>
                        )}

                        <p className="text-gm-ink-dim text-sm">
                            <a
                                href={ISSUES_URL}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="hover:text-gm-cyan underline underline-offset-2">
                                {text("finder.detail.missing")}
                            </a>
                        </p>
                    </div>
                </article>
            </div>
        </PageLayout>
    );
}
