"use client";

import { ExternalLink, Rss } from "lucide-react";

import { READING_LIST } from "~/content/reading";
import { useI18n } from "~/contexts/LanguageContext";
import { ACCOUNT_API_URL } from "~/env";
import { feedLanguage, weekHighlights, type NewsItem } from "~/lib/news";
import { useNews } from "~/lib/useNews";

import { PageLayout } from "../layout/PageLayout";
import { NewsItemCard } from "./NewsItemCard";

function Items({ id, title, items }: { id: string; title: string; items: readonly NewsItem[] }) {
    return (
        <section aria-labelledby={id} className="grid gap-3">
            <h2 id={id} className="font-display text-gm-ink text-xl">
                {title}
            </h2>
            <ul className="grid grid-cols-[minmax(0,1fr)] gap-4 md:grid-cols-2">
                {items.map(item => (
                    <li key={item.url} className="min-w-0">
                        <NewsItemCard item={item} />
                    </li>
                ))}
            </ul>
        </section>
    );
}

/** First-party places to read on. Static, so it is there also when the feed is not. */
function ReadingList() {
    const { t, pick } = useI18n();
    return (
        <section aria-labelledby="news-reading" className="grid gap-3">
            <h2 id="news-reading" className="font-display text-gm-ink text-xl">
                {t("news.reading")}
            </h2>
            <ul className="grid grid-cols-[minmax(0,1fr)] gap-x-6 gap-y-3 md:grid-cols-2">
                {READING_LIST.map(entry => (
                    <li key={entry.url} className="min-w-0 text-sm leading-relaxed">
                        <a
                            href={entry.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-gm-cyan hover:text-gm-ink focus-visible:outline-gm-cyan rounded font-semibold underline underline-offset-4 focus-visible:outline-3">
                            {entry.name}
                            <ExternalLink className="ms-1 inline h-3.5 w-3.5 align-[-0.1em]" aria-hidden="true" />
                            <span className="sr-only"> {t("news.external")}</span>
                        </a>
                        <p className="text-gm-ink-soft">{pick(entry.why)}</p>
                    </li>
                ))}
            </ul>
        </section>
    );
}

export function NewsPage() {
    const { t, language } = useI18n();
    const items = useNews();
    const week = items ? weekHighlights(items, Date.now()) : [];
    const rest = items?.filter(item => !week.includes(item)) ?? [];
    const sources = [...new Set((items ?? []).map(item => item.source))]
        .sort((a, b) => a.localeCompare(b, language))
        .join(", ");

    return (
        <PageLayout>
            <div className="container mx-auto grid max-w-5xl grid-cols-[minmax(0,1fr)] gap-8 px-4 py-8 sm:py-12">
                <header className="grid gap-3">
                    <p className="text-gm-cyan text-sm font-bold tracking-widest uppercase">{t("news.kicker")}</p>
                    <h1 className="font-display text-gm-ink text-[clamp(2rem,5vw,3.25rem)] leading-[1.05] [text-wrap:balance]">
                        {t("news.title")}
                    </h1>
                    <p className="text-gm-ink-soft max-w-3xl text-lg leading-relaxed">{t("news.lead")}</p>
                    {ACCOUNT_API_URL ? (
                        <a
                            href={`${ACCOUNT_API_URL}/v1/feed.xml?lang=${feedLanguage(language)}`}
                            className="text-gm-gold inline-flex items-center gap-1.5 justify-self-start text-sm font-semibold underline underline-offset-4">
                            <Rss className="h-4 w-4" aria-hidden="true" />
                            {t("news.rss")}
                        </a>
                    ) : null}
                </header>

                {items === undefined ? (
                    <p className="text-gm-ink-dim min-h-[40vh]" aria-busy="true">
                        {t("news.loading")}
                    </p>
                ) : items === null || items.length === 0 ? (
                    <p role="status" className="text-gm-ink-soft">
                        {items === null ? t("news.offline") : t("news.empty")}
                    </p>
                ) : (
                    <>
                        {week.length ? <Items id="news-week" title={t("news.week")} items={week} /> : null}
                        {rest.length ? <Items id="news-all" title={t("news.all")} items={rest} /> : null}
                        <p className="border-gm-line text-gm-ink-dim border-t-2 pt-4 text-sm leading-relaxed">
                            {t("news.auto")} {t("news.sources", { sources })}
                        </p>
                    </>
                )}

                <ReadingList />
            </div>
        </PageLayout>
    );
}
