"use client";

import { useMemo, useState } from "react";

import { CopyButton } from "~/components/CopyButton";
import { Preview } from "~/components/editor/Preview";
import { RichText } from "~/components/RichText";
import { useI18n } from "~/contexts/LanguageContext";
import { COMPONENTS, type ComponentCategory, type ComponentEntry } from "~/content/components";
import { useInView } from "~/lib/useInView";

import { PageLayout } from "../layout/PageLayout";

const CATEGORIES: readonly ComponentCategory[] = ["actions", "display", "navigation", "forms", "feedback", "overlays"];

function Code({ title, code }: { title: string; code: string }) {
    if (!code.trim()) return null;
    return (
        <div className="min-w-0">
            <div className="mb-1 flex items-center justify-between gap-2">
                <p className="text-gm-ink-dim [font-family:var(--font-code)] text-xs font-semibold">{title}</p>
                <CopyButton text={code} />
            </div>
            <pre
                className="gm-inset max-h-72 overflow-auto p-3 [font-family:var(--font-code)] text-xs leading-relaxed"
                tabIndex={0}>
                <code>{code}</code>
            </pre>
        </div>
    );
}

function ComponentCard({ entry }: { entry: ComponentEntry }) {
    const { t, pick } = useI18n();
    const [variant, setVariant] = useState<"css" | "tailwind">("css");
    const [ref, seen] = useInView<HTMLElement>();
    const files = variant === "css" ? entry.css : entry.tailwind;
    const title = pick(entry.title);
    return (
        <article
            ref={ref}
            id={entry.id}
            className="gm-panel grid scroll-mt-24 gap-4 p-4 sm:p-5"
            aria-labelledby={`${entry.id}-title`}>
            <header className="flex flex-wrap items-start gap-3">
                <div className="min-w-0 flex-[1_1_18rem]">
                    <h2 id={`${entry.id}-title`} className="font-display text-gm-ink text-xl">
                        {title}
                    </h2>
                    <p className="text-gm-ink-soft mt-1 max-w-[70ch] text-sm leading-relaxed">
                        <RichText text={pick(entry.blurb)} />
                    </p>
                </div>
                <div
                    role="group"
                    aria-label={t("components.variant")}
                    className="gm-inset flex items-center gap-0.5 rounded-full p-0.5">
                    {(["css", "tailwind"] as const).map(option => (
                        <button
                            key={option}
                            type="button"
                            aria-pressed={variant === option}
                            onClick={() => setVariant(option)}
                            className={`focus-visible:outline-gm-cyan min-h-9 cursor-pointer rounded-full px-3 text-xs font-bold focus-visible:outline-2 ${
                                variant === option ? "bg-gm-grape text-gm-ink" : "text-gm-ink-dim hover:text-gm-ink"
                            }`}>
                            {option === "css" ? "HTML + CSS" : "Tailwind v4"}
                        </button>
                    ))}
                </div>
            </header>

            <div className="fm-browser">
                {seen ? (
                    <Preview
                        engine={variant}
                        files={files}
                        width={640}
                        height={entry.height ?? 180}
                        title={`${title} (${variant === "css" ? "CSS" : "Tailwind"})`}
                        delay={0}
                    />
                ) : (
                    <div style={{ height: entry.height ?? 180 }} className="fm-paper" />
                )}
            </div>

            <div className="grid gap-3 lg:grid-cols-2">
                <Code title="index.html" code={files.html} />
                <Code title={variant === "css" ? "style.css" : "styles.css"} code={files.css} />
            </div>

            {entry.a11y && entry.a11y.length > 0 && (
                <ul className="text-gm-ink-soft grid list-disc gap-1 ps-5 text-sm" aria-label={t("components.a11y")}>
                    {entry.a11y.map((note, index) => (
                        <li key={index}>
                            <RichText text={pick(note)} />
                        </li>
                    ))}
                </ul>
            )}
        </article>
    );
}

export function ComponentGallery() {
    const { t } = useI18n();
    const [category, setCategory] = useState<ComponentCategory | "all">("all");
    const shown = useMemo(
        () => COMPONENTS.filter(entry => category === "all" || entry.category === category),
        [category],
    );
    return (
        <PageLayout>
            <section className="container mx-auto grid gap-5 px-4 py-8">
                <header>
                    <h1 className="font-display text-gm-ink text-3xl sm:text-4xl">{t("components.title")}</h1>
                    <p className="text-gm-ink-soft mt-2 max-w-2xl leading-relaxed">
                        {t("components.lead", { count: COMPONENTS.length })}
                    </p>
                </header>
                <div role="group" aria-label={t("components.filter")} className="flex flex-wrap gap-2">
                    {(["all", ...CATEGORIES] as const).map(option => (
                        <button
                            key={option}
                            type="button"
                            aria-pressed={category === option}
                            onClick={() => setCategory(option)}
                            className={`focus-visible:outline-gm-cyan min-h-10 cursor-pointer rounded-full border-2 px-4 text-sm font-semibold focus-visible:outline-2 ${
                                category === option
                                    ? "border-gm-grape-hi bg-gm-grape text-gm-ink"
                                    : "border-gm-line bg-gm-night text-gm-ink-soft hover:text-gm-ink"
                            }`}>
                            {t(`components.category.${option}`)}
                        </button>
                    ))}
                </div>
                <div className="grid gap-5">
                    {shown.map(entry => (
                        <ComponentCard key={entry.id} entry={entry} />
                    ))}
                </div>
            </section>
        </PageLayout>
    );
}
