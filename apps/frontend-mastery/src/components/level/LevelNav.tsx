"use client";

import { separator } from "@mastery/i18n/languages";
import { ArrowLeft, ArrowRight } from "lucide-react";
import Link from "next/link";

import { useI18n } from "~/contexts/LanguageContext";
import { levelPath } from "~/lib/levels";

/** Breadcrumb line above a level: the course, the position and the neighbours. */
export function LevelCrumbs({
    course,
    number,
    total,
    nextTitle,
    previousId,
    nextId,
}: {
    course: string;
    number: number;
    total: number;
    nextTitle: string;
    previousId?: string;
    nextId?: string;
}) {
    const { t, language } = useI18n();
    const link =
        "text-gm-ink-soft hover:text-gm-ink focus-visible:outline-gm-cyan inline-flex min-h-10 items-center gap-1.5 rounded-lg text-sm font-semibold focus-visible:outline-2";
    return (
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
            <Link href="/#courses" className={link}>
                <ArrowLeft className="h-4 w-4 rtl:rotate-180" aria-hidden="true" />
                {t("level.allCourses")}
            </Link>
            <p className="text-gm-ink-dim text-sm">
                {course}
                {separator(language)}
                {t("level.position", { number, total })}
            </p>
            <div className="ms-auto flex items-center gap-3">
                {previousId && (
                    <Link href={levelPath(previousId)} className={link}>
                        {t("level.previous")}
                    </Link>
                )}
                {nextId && (
                    <Link href={levelPath(nextId)} className={link} aria-label={`${t("level.next")}: ${nextTitle}`}>
                        {t("level.next")}
                        <ArrowRight className="h-4 w-4 rtl:rotate-180" aria-hidden="true" />
                    </Link>
                )}
            </div>
        </div>
    );
}
