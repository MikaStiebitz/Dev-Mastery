"use client";

import { courseCertificate } from "@mastery/app/certificate";
import { useAppProgress } from "@mastery/app/store";
import { ArrowLeft, Printer, Lock } from "lucide-react";
import Link from "next/link";
import { useEffect, useId, useState } from "react";

import { roboticsApp } from "~/app.config";
import { PageLayout } from "~/components/layout/PageLayout";
import { ShareCertificateButton } from "~/components/share/ShareButtons";
import { findCourseContent } from "~/content";
import { useI18n } from "~/contexts/LanguageContext";
import { progressStore, useHydrated } from "~/lib/progress";
import { SITE_URL } from "~/env";

const NAME_KEY = `${roboticsApp.storageKeys.progress}-certificate-name`;

/** The name on the certificate stays on this device, never in the account. */
function readName(): string {
    try {
        return window.localStorage.getItem(NAME_KEY) ?? "";
    } catch {
        return "";
    }
}

export function CertificatePage({ courseId }: { courseId: string }) {
    const { t, pick, language } = useI18n();
    const progress = useAppProgress(progressStore);
    const hydrated = useHydrated();
    const nameId = useId();
    const [name, setName] = useState("");
    const course = findCourseContent(courseId);
    const config = roboticsApp.findCourse(courseId);

    useEffect(() => setName(readName()), []);
    const change = (value: string) => {
        setName(value);
        try {
            window.localStorage.setItem(NAME_KEY, value);
        } catch {
            /* a blocked storage only means the name is not remembered */
        }
    };

    if (!course || !config) {
        return (
            <PageLayout>
                <p className="container mx-auto px-4 py-20 text-center">{t("exam.unknown")}</p>
            </PageLayout>
        );
    }

    const certificate = hydrated ? courseCertificate(roboticsApp, progress, config) : null;
    const date = certificate
        ? new Intl.DateTimeFormat(language, { dateStyle: "long" }).format(new Date(certificate.earnedAt || Date.now()))
        : "";
    const trimmed = name.trim();

    return (
        <PageLayout>
            <div className="container mx-auto px-4 py-8 sm:py-12">
                <div className="mx-auto max-w-3xl">
                    <Link
                        href={`/#course-${courseId}`}
                        className="text-gm-ink-soft hover:text-gm-ink focus-visible:outline-gm-cyan -ms-1 inline-flex min-h-11 items-center gap-2 rounded-lg px-1 text-sm font-semibold focus-visible:outline-3 focus-visible:outline-offset-2">
                        <ArrowLeft className="h-4 w-4 rtl:rotate-180" aria-hidden="true" />
                        {pick(course.title)}
                    </Link>
                    <h1 className="font-display text-gm-ink mt-2 text-[clamp(1.7rem,4vw,2.6rem)] leading-[1.05] [text-wrap:balance]">
                        {t("certificate.title")}
                    </h1>

                    {!hydrated ? (
                        <div
                            className="gm-panel mt-6 h-64 animate-pulse motion-reduce:animate-none"
                            aria-hidden="true"
                        />
                    ) : !certificate ? (
                        <div className="gm-panel mt-6 flex flex-col items-start gap-3 p-6" role="status">
                            <Lock className="text-gm-ink-dim h-6 w-6" aria-hidden="true" />
                            <h2 className="font-display text-gm-ink text-xl">{t("certificate.locked.title")}</h2>
                            <p className="text-gm-ink-soft">{t("certificate.locked.body")}</p>
                            <Link href={`/#course-${courseId}`} className="btn-arcade btn-arcade-cyan btn-arcade-sm">
                                {t("certificate.locked.go")}
                            </Link>
                        </div>
                    ) : (
                        <>
                            <div className="mt-6 grid gap-2 print:hidden">
                                <label htmlFor={nameId} className="text-gm-ink text-sm font-bold">
                                    {t("certificate.nameLabel")}
                                </label>
                                <input
                                    id={nameId}
                                    type="text"
                                    // Empty, it follows the page, so the placeholder does too
                                    dir={name ? "auto" : undefined}
                                    value={name}
                                    maxLength={60}
                                    autoComplete="name"
                                    placeholder={t("certificate.namePlaceholder")}
                                    onChange={event => change(event.target.value)}
                                    className="bg-gm-void border-gm-line text-gm-ink placeholder:text-gm-ink-dim focus-visible:outline-gm-cyan min-h-11 rounded-xl border-2 px-4 text-base focus-visible:outline-3 focus-visible:outline-offset-2"
                                />
                                <p className="text-gm-ink-dim text-sm">{t("certificate.nameHint")}</p>
                            </div>

                            <section
                                className="print-area mt-6 rounded-[1.25rem] border-4 border-[#F3CF31] bg-[#051B10] p-3 text-[#F0F8F1]"
                                aria-label={t("certificate.heading")}>
                                <div className="rounded-[0.9rem] border-2 border-[#007578] px-5 py-10 text-center sm:px-12 sm:py-14">
                                    {/* The name is English: Turkish capitals would make it "ROBOTİCS". */}
                                    <p
                                        lang="en"
                                        className="text-sm font-bold tracking-[0.2em] text-[#F3CF31] uppercase">
                                        Robotics Mastery
                                    </p>
                                    <h2 className="font-display mt-3 text-[clamp(1.1rem,5vw,2.6rem)] leading-tight [text-wrap:balance] [overflow-wrap:anywhere] hyphens-auto">
                                        {t("certificate.heading")}
                                    </h2>
                                    <p className="mt-8 text-sm text-[#BBD7D9]">{t("certificate.awardedTo")}</p>
                                    <p className="font-display mt-2 min-h-[1.2em] text-[clamp(1.5rem,4vw,2.4rem)] break-words text-[#75F97F]">
                                        {trimmed || "—"}
                                    </p>
                                    <p className="mt-6 text-sm text-[#BBD7D9]">{t("certificate.completed")}</p>
                                    <p className="font-display mt-1 text-xl">
                                        {t("certificate.in", { course: pick(course.title) })}
                                    </p>
                                    <p className="mt-6 text-sm text-[#BBD7D9]">
                                        {t("certificate.score", {
                                            percent: certificate.examPercent ?? 100,
                                            stars: certificate.stars,
                                            max: certificate.maxStars,
                                        })}
                                    </p>
                                    <p className="mt-1 text-sm text-[#BBD7D9]">{t("certificate.date", { date })}</p>
                                    <p className="mt-8 text-xs text-[#8BB0B2]">
                                        {t("certificate.verify")} · {SITE_URL.replace(/^https?:\/\//, "")}
                                    </p>
                                </div>
                            </section>

                            <div className="mt-5 flex flex-wrap gap-3 print:hidden">
                                <button
                                    type="button"
                                    onClick={() => window.print()}
                                    className="btn-arcade btn-arcade-lime btn-arcade-sm">
                                    <Printer className="h-4 w-4" aria-hidden="true" />
                                    {t("certificate.print")}
                                </button>
                                <ShareCertificateButton courseId={courseId} name={name} />
                            </div>
                        </>
                    )}
                </div>
            </div>
        </PageLayout>
    );
}
