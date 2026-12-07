"use client";

import { Preview } from "~/components/editor/Preview";
import { RichText } from "~/components/RichText";
import { useI18n } from "~/contexts/LanguageContext";
import { RULE_SECTIONS, type Rule } from "~/content/rules";
import { useInView } from "~/lib/useInView";

import { PageLayout } from "../layout/PageLayout";
import { ContrastChecker, FluidTypeTool } from "./RuleTools";

function Demo({ rule }: { rule: Rule }) {
    const { t, pick } = useI18n();
    const [ref, seen] = useInView<HTMLDivElement>();
    const demo = rule.demo;
    if (!demo) return null;
    const height = demo.height ?? 140;
    const title = pick(rule.title);
    return (
        <div ref={ref} className="mt-3 grid gap-3 sm:grid-cols-2">
            {(
                [
                    ["bad", demo.bad, t("rules.bad")],
                    ["good", demo.good, t("rules.good")],
                ] as const
            ).map(([kind, files, label]) => (
                <figure key={kind} className="min-w-0">
                    <figcaption
                        className={`mb-1 text-xs font-bold tracking-wide uppercase ${kind === "good" ? "text-gm-lime" : "text-gm-coral"}`}>
                        {label}
                    </figcaption>
                    <div className="fm-browser">
                        {seen ? (
                            <Preview
                                engine="css"
                                files={files}
                                width={360}
                                height={height}
                                title={`${title}: ${label}`}
                                delay={0}
                            />
                        ) : (
                            <div className="fm-paper" style={{ height }} />
                        )}
                    </div>
                </figure>
            ))}
        </div>
    );
}

export function RulesPage() {
    const { t, pick } = useI18n();
    return (
        <PageLayout>
            <section className="container mx-auto grid gap-8 px-4 py-8">
                <header>
                    <h1 className="font-display text-gm-ink text-3xl sm:text-4xl">{t("rules.title")}</h1>
                    <p className="text-gm-ink-soft mt-2 max-w-2xl leading-relaxed">{t("rules.lead")}</p>
                    <nav aria-label={t("rules.sections")} className="mt-4 flex flex-wrap gap-2">
                        {RULE_SECTIONS.map(section => (
                            <a
                                key={section.id}
                                href={`#${section.id}`}
                                className="border-gm-line bg-gm-night text-gm-ink-soft hover:text-gm-ink focus-visible:outline-gm-cyan inline-flex min-h-10 items-center rounded-full border-2 px-4 text-sm font-semibold focus-visible:outline-2">
                                {pick(section.title)}
                            </a>
                        ))}
                    </nav>
                </header>

                <div className="grid gap-4 lg:grid-cols-2">
                    <ContrastChecker />
                    <FluidTypeTool />
                </div>

                {RULE_SECTIONS.map(section => (
                    <section
                        key={section.id}
                        id={section.id}
                        aria-labelledby={`${section.id}-title`}
                        className="grid scroll-mt-24 gap-4">
                        <div>
                            <h2 id={`${section.id}-title`} className="font-display text-gm-ink text-2xl sm:text-3xl">
                                {pick(section.title)}
                            </h2>
                            <p className="text-gm-ink-soft mt-1 max-w-[70ch] text-sm leading-relaxed">
                                {pick(section.intro)}
                            </p>
                        </div>
                        <ul className="grid gap-3">
                            {section.rules.map(rule => (
                                <li key={rule.id} id={`${section.id}-${rule.id}`} className="gm-panel p-4 sm:p-5">
                                    <h3 className="text-gm-ink font-semibold">{pick(rule.title)}</h3>
                                    <p className="text-gm-ink-soft mt-1 max-w-[70ch] text-sm leading-relaxed">
                                        <RichText text={pick(rule.body)} />
                                    </p>
                                    <Demo rule={rule} />
                                </li>
                            ))}
                        </ul>
                    </section>
                ))}
            </section>
        </PageLayout>
    );
}
