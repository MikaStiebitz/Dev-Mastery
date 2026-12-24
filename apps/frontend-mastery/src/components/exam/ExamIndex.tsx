"use client";

import { courseCertificate } from "@mastery/app/certificate";
import { isCourseComplete } from "@mastery/app";
import { Names } from "@mastery/app/Names";
import { localize } from "@mastery/app/registry";
import { useAppProgress } from "@mastery/app/store";
import { Award, ArrowRight, GraduationCap, Lock } from "lucide-react";
import Link from "next/link";

import { frontendApp } from "~/app.config";
import { examPath } from "~/lib/levels";
import { useI18n } from "~/contexts/LanguageContext";
import { passPercent } from "~/lib/extrasSync";
import { progressStore, useHydrated } from "~/lib/progress";

import { PageLayout } from "../layout/PageLayout";
import { CertificatePanel } from "./CertificatePanel";

/** The three exams: locked until the course is done, with the best result and the certificate. */
export function ExamIndex() {
    const { t, language } = useI18n();
    const progress = useAppProgress(progressStore);
    const hydrated = useHydrated();

    return (
        <PageLayout>
            <section className="container mx-auto px-4 py-8">
                <h1 className="font-display text-gm-ink text-2xl sm:text-3xl">{t("exam.title")}</h1>
                <p className="text-gm-ink-soft mt-1 max-w-2xl text-sm">{t("exam.lead")}</p>

                <ul className="mt-6 grid gap-4">
                    {frontendApp.courses
                        .filter(course => frontendApp.exams?.some(exam => exam.course === course.id))
                        .map(course => {
                            const complete = hydrated && isCourseComplete(frontendApp, progress, course);
                            const result = hydrated ? progress.exams?.[course.id] : undefined;
                            const certificate = hydrated ? courseCertificate(frontendApp, progress, course) : null;
                            const needed = passPercent(course.id);
                            return (
                                <li key={course.id} className="grid gap-4">
                                    <div className="gm-panel flex flex-wrap items-center gap-4 p-4 sm:p-5">
                                        <GraduationCap className="text-gm-cyan h-8 w-8 shrink-0" aria-hidden="true" />
                                        <div className="min-w-0 flex-[1_1_12rem]">
                                            <h2 className="font-display text-gm-ink text-lg">
                                                <Names text={localize(course.title, language)} language={language} />
                                            </h2>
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
                                        {/* The exam page lets anyone sit the exam; only the certificate also needs every level. */}
                                        {hydrated && !complete && (
                                            <p className="text-gm-ink-dim flex items-center gap-2 text-sm">
                                                <Lock className="h-4 w-4 shrink-0" aria-hidden="true" />
                                                {t("exam.lockedCourse")}
                                            </p>
                                        )}
                                        <Link
                                            href={examPath(course.id)}
                                            className="btn-arcade btn-arcade-lime btn-arcade-sm">
                                            {result ? t("exam.again") : t("exam.start")}
                                            <ArrowRight className="h-4 w-4 rtl:rotate-180" aria-hidden="true" />
                                        </Link>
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
