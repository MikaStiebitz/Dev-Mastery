"use client";

import { ExternalLink } from "lucide-react";

import { useI18n } from "~/contexts/LanguageContext";
import { LINKS, type LinkKind } from "~/content/inspiration";

import { PageLayout } from "../layout/PageLayout";

const KINDS: readonly LinkKind[] = [
    "awards",
    "gallery",
    "ui-kit",
    "headless",
    "tailwind",
    "type-color",
    "tools",
    "learn",
];

function host(url: string): string {
    try {
        return new URL(url).hostname.replace(/^www\./, "");
    } catch {
        return url;
    }
}

export function InspirationPage() {
    const { t, pick } = useI18n();
    return (
        <PageLayout>
            <section className="container mx-auto grid gap-8 px-4 py-8">
                <header>
                    <h1 className="font-display text-gm-ink text-3xl sm:text-4xl">{t("inspiration.title")}</h1>
                    <p className="text-gm-ink-soft mt-2 max-w-2xl leading-relaxed">
                        {t("inspiration.lead", { count: LINKS.length })}
                    </p>
                    <p className="text-gm-ink-dim mt-2 text-xs">{t("inspiration.note")}</p>
                </header>
                {KINDS.map(kind => {
                    const links = LINKS.filter(link => link.kind === kind);
                    if (links.length === 0) return null;
                    return (
                        <section key={kind} aria-labelledby={`kind-${kind}`} className="grid gap-3">
                            <div>
                                <h2 id={`kind-${kind}`} className="font-display text-gm-ink text-2xl">
                                    {t(`inspiration.kind.${kind}`)}
                                </h2>
                                <p className="text-gm-ink-dim text-sm">{t(`inspiration.kind.${kind}.hint`)}</p>
                            </div>
                            <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                                {links.map(link => (
                                    <li key={link.id}>
                                        <a
                                            href={link.url}
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            className="gm-panel hover:border-gm-cyan focus-visible:outline-gm-cyan grid h-full content-start gap-1.5 p-4 focus-visible:outline-3">
                                            <span className="text-gm-ink flex items-center gap-2 font-semibold">
                                                {link.name}
                                                <ExternalLink
                                                    className="text-gm-ink-dim h-3.5 w-3.5 shrink-0"
                                                    aria-hidden="true"
                                                />
                                                <span className="sr-only">{t("inspiration.external")}</span>
                                            </span>
                                            <span className="text-gm-ink-soft text-sm leading-relaxed">
                                                {pick(link.blurb)}
                                            </span>
                                            <span className="text-gm-ink-dim [font-family:var(--font-code)] text-xs">
                                                {host(link.url)}
                                            </span>
                                        </a>
                                    </li>
                                ))}
                            </ul>
                        </section>
                    );
                })}
            </section>
        </PageLayout>
    );
}
