"use client";

import { ArrowRight } from "lucide-react";
import Link from "next/link";

import { useI18n } from "~/contexts/LanguageContext";
import { useNews } from "~/lib/useNews";

import { NewsItemCard } from "./NewsItemCard";

/** The three newest items on the home page. Nothing at all while there are none. */
export function NewsTeaser() {
    const { t } = useI18n();
    const items = useNews();
    if (!items?.length) return null;
    return (
        <section aria-labelledby="home-news" className="container mx-auto px-4 pt-20 sm:pt-24">
            <div className="flex flex-wrap items-end justify-between gap-3">
                <h2 id="home-news" className="font-display text-gm-ink text-[clamp(1.4rem,3vw,2rem)] leading-tight">
                    {t("home.news.title")}
                </h2>
                <Link href="/news/" className="text-gm-cyan inline-flex items-center gap-1.5 text-sm font-semibold">
                    {t("home.news.button")}
                    <ArrowRight className="h-4 w-4 rtl:rotate-180" aria-hidden="true" />
                </Link>
            </div>
            <ul className="mt-6 grid grid-cols-[minmax(0,1fr)] gap-4 md:grid-cols-3">
                {items.slice(0, 3).map(item => (
                    <li key={item.url} className="min-w-0">
                        <NewsItemCard item={item} />
                    </li>
                ))}
            </ul>
        </section>
    );
}
