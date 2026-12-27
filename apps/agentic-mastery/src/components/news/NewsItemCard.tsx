"use client";

import { ExternalLink } from "lucide-react";
import Link from "next/link";

import { COURSES, coursePath } from "~/content";
import { useI18n } from "~/contexts/LanguageContext";
import { feedLanguage, type NewsItem } from "~/lib/news";

export function NewsItemCard({ item }: { item: NewsItem }) {
    const { t, pick, language } = useI18n();
    const course = COURSES.find(entry => entry.id === item.course);
    const date = new Date(item.publishedAt).toLocaleDateString(language, { day: "numeric", month: "long" });
    return (
        <article className="gm-panel flex h-full min-w-0 flex-col gap-2 p-4 sm:p-5">
            <p className="text-gm-ink-dim text-xs">
                <bdi className="text-gm-cyan font-semibold">{item.source}</bdi> ·{" "}
                <time dateTime={item.publishedAt}>{date}</time>
            </p>
            <h3 className="text-gm-ink text-base leading-snug font-bold [overflow-wrap:anywhere]">
                <a
                    href={item.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="hover:text-gm-cyan focus-visible:outline-gm-cyan rounded underline-offset-4 hover:underline focus-visible:outline-3">
                    <bdi lang="en">{item.title}</bdi>
                    <ExternalLink className="ms-1 inline h-3.5 w-3.5 align-[-0.1em]" aria-hidden="true" />
                    <span className="sr-only"> {t("news.external")}</span>
                </a>
            </h3>
            <p
                lang={feedLanguage(language)}
                dir="ltr"
                data-ai-generated="true"
                className="text-gm-ink-soft text-sm leading-relaxed">
                {pick(item.summary)}
            </p>
            {course ? (
                <p className="text-gm-ink-dim mt-auto text-xs">
                    {t("news.course")}{" "}
                    <Link href={coursePath(course.id)} className="text-gm-cyan underline underline-offset-4">
                        {pick(course.title)}
                    </Link>
                </p>
            ) : null}
        </article>
    );
}
