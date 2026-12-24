"use client";

import { courseCertificate } from "@mastery/app/certificate";
import { isCourseComplete } from "@mastery/app";
import { localize } from "@mastery/app/registry";
import { Award, ArrowRight, GraduationCap, Lock } from "lucide-react";
import Link from "next/link";

import { pythonApp } from "~/app.config";
import { useI18n } from "~/contexts/LanguageContext";
import { passPercent } from "~/lib/exam";
import { useHydrated, useProgress } from "~/lib/progress";

import { PageLayout } from "../layout/PageLayout";
import { CertificatePanel } from "./CertificatePanel";

/** The three exams: locked until the course is done, with the best result and the certificate. */
export function ExamIndex() {
    const { t, language } = useI18n();
    const progress = useProgress();
    const hydrated = useHydrated();

    return (
        <PageLayout>
            <section className="container mx-auto px-4 py-8">
                <h1 className="font-display text-gm-ink text-2xl sm:text-3xl">{t("exam.title")}</h1>
                <p className="text-gm-ink-soft mt-1 max-w-2xl text-sm">{t("exam.lead")}</p>

                <ul className="mt-6 grid gap-4">
                    {pythonApp.courses.map(course => {
                        const complete = hydrated && isCourseComplete(pythonApp, progress, course);
                        const result = hydrated ? progress.exams?.[course.id] : undefined;
                        const certificate = hydrated ? courseCertificate(pythonApp, progress, course) : null;
                        const needed = passPercent(course.id);
                        return (
                            <li key={course.id} className="grid gap-4">
                                <div className="gm-panel flex flex-wrap items-center gap-4 p-4 sm:p-5">
                                    <GraduationCap className="text-gm-cyan h-8 w-8 shrink-0" aria-hidden="true" />
                                    {/* The basis lets the button wrap below on a phone, instead of squeezing the title. */}
                                    <div className="min-w-0 flex-1 basis-48">
                                        <h2 className="font-display text-gm-ink text-lg break-words hyphens-auto">{localize(course.title, language)}</h2>
                                        <p className="text-gm-ink-dim text-sm">
                                            {result
                                                ? t("exam.best", { percent: result.percent, needed })
                                                : t("exam.needed", { needed })}
                                        </p>
                                    </div>
                                    {certificate && (
                                        <span className="text-gm-gold inline-flex items-center gap-2 text-sm font-semibold">
                                            <Award className="h-4 w-4" aria-hidden="true" />
                                            {t("course.certified")}
                                        </span>
                                    )}
                                    {complete || !hydrated ? (
                                        <Link href={`/exam/${course.id}/`} className="btn-arcade btn-arcade-lime btn-arcade-sm">
                                            {result ? t("exam.again") : t("exam.start")}
                                            <ArrowRight className="h-4 w-4 rtl:rotate-180" aria-hidden="true" />
                                        </Link>
                                    ) : (
                                        <p className="text-gm-ink-dim flex items-center gap-2 text-sm">
                                            <Lock className="h-4 w-4 shrink-0" aria-hidden="true" />
                                            {t("exam.lockedCourse")}
                                        </p>
                                    )}
                                </div>
                                {certificate && <CertificatePanel certificate={certificate} />}
                            </li>
                        );
                    })}
                </ul>
            </section>
        </PageLayout>
    );
}
