"use client";

import { courseCertificate, isCourseComplete } from "@mastery/app";
import { separator } from "@mastery/i18n/languages";
import { Award, ArrowRight } from "lucide-react";
import Link from "next/link";

import { rustApp } from "~/app.config";
import { useI18n } from "~/contexts/LanguageContext";
import { examPath } from "~/content/courses";
import { useExamResults } from "~/lib/examResults";
import { useHydrated, useProgress } from "~/lib/progress";

/** One exam per course, with the best result and whether the certificate is earned. */
export function ExamIndex() {
    const { t, language, pick, plural } = useI18n();
    const progress = useProgress();
    const hydrated = useHydrated();
    const results = useExamResults();
    return (
        <div className="mx-auto flex max-w-3xl flex-col gap-6">
            <header className="flex flex-col gap-2">
                <h1 className="font-display text-gm-ink text-2xl sm:text-3xl">{t("exam.index.title")}</h1>
                <p className="text-gm-ink-soft">{t("exam.index.intro")}</p>
            </header>
            <ul className="flex flex-col gap-3">
                {rustApp.courses.map(course => {
                    const record = hydrated ? results[course.id] : undefined;
                    const complete = hydrated && isCourseComplete(rustApp, progress, course);
                    const certified = hydrated && courseCertificate(rustApp, progress, course) !== null;
                    return (
                        <li key={course.id}>
                            <Link
                                href={examPath(course.id)}
                                className="gm-panel hover:border-gm-cyan focus-visible:outline-gm-cyan flex items-center gap-4 rounded-[1rem] border-2 border-transparent p-4 transition-colors duration-150 focus-visible:outline-3 focus-visible:outline-offset-2">
                                <Award
                                    className={`h-8 w-8 shrink-0 ${certified ? "text-gm-gold" : "text-gm-ink-dim"}`}
                                    aria-hidden="true"
                                />
                                <span className="min-w-0 flex-1">
                                    <span className="text-gm-cyan block text-xs font-bold tracking-wide uppercase">
                                        {t(`tier.${course.tier}`)}
                                    </span>
                                    <span className="text-gm-ink block font-semibold">{pick(course.title)}</span>
                                    <span className="text-gm-ink-dim block text-sm">
                                        {certified
                                            ? t("exam.index.certified")
                                            : record?.passed
                                              ? t("exam.index.passedLevels")
                                              : complete
                                                ? t("exam.index.ready")
                                                : t("exam.index.open")}
                                        {record &&
                                            `${separator(language)}${plural("exam.best", record.attempts, { solved: record.bestSolved, total: record.total })}`}
                                    </span>
                                </span>
                                <ArrowRight
                                    className="text-gm-cyan h-5 w-5 shrink-0 rtl:rotate-180"
                                    aria-hidden="true"
                                />
                            </Link>
                        </li>
                    );
                })}
            </ul>
        </div>
    );
}
