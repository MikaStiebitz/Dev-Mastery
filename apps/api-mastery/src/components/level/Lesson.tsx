"use client";

import { BookOpen } from "lucide-react";

import { RichText } from "~/components/RichText";
import type { Localized } from "~/content/types";
import { useI18n } from "~/contexts/LanguageContext";

/** The short lesson before a task: a few paragraphs in a readable column. */
export function Lesson({ paragraphs }: { paragraphs: readonly Localized[] }) {
    const { t, pick } = useI18n();
    return (
        <section className="gm-panel p-5 sm:p-7" aria-label={t("level.lesson")}>
            <h2 className="text-gm-cyan flex items-center gap-2 text-sm font-bold">
                <BookOpen className="h-4 w-4" aria-hidden="true" />
                {t("level.lesson")}
            </h2>
            <div className="lesson-measure mt-3 grid gap-3 leading-relaxed">
                {paragraphs.map((paragraph, index) => (
                    <p key={index} className="text-gm-ink">
                        <RichText text={pick(paragraph)} />
                    </p>
                ))}
            </div>
        </section>
    );
}
