"use client";

import { Rss } from "lucide-react";

import { useI18n } from "~/contexts/LanguageContext";
import { ACCOUNT_API_URL } from "~/env";
import { weekHighlights, type NewsItem } from "~/lib/news";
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

export function NewsPage() {
    const { t, language } = useI18n();
    const items = useNews();
    const week = items ? weekHighlights(items, Date.now()) : [];
    const rest = items?.filter(item => !week.includes(item)) ?? [];
    const sources = [...new Set((items ?? []).map(item => item.source))].sort().join(", ");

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
                            href={`${ACCOUNT_API_URL}/v1/feed.xml?lang=${language === "de" ? "de" : "en"}`}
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
                            {t("news.auto")}. {t("news.sources", { sources })}
                        </p>
                    </>
                )}
            </div>
        </PageLayout>
    );
}
