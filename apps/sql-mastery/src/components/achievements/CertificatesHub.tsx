"use client";

import { Award, ChevronDown, GraduationCap, Lock, Play, Sparkles } from "lucide-react";
import Link from "next/link";
import { useState } from "react";

import { useI18n } from "~/contexts/LanguageContext";
import { courseLevels, coursePath } from "~/content";
import { examPath } from "~/content/exams";
import { certificateTitle, type Certificate } from "~/lib/certificate";
import { isCourseUnlocked, useHydrated, useProgress } from "~/lib/progress";
import { useCertificates } from "~/lib/useCertificates";

import { CertificatePanel } from "../exam/CertificatePanel";

/**
 * Every course with its progress, where its certificate stands, and the certificate itself once
 * earned: the one place to download or share a certificate again, without going through the exam.
 */
export function CertificatesHub() {
    const { t } = useI18n();
    const certificates = useCertificates();

    return (
        <section aria-labelledby="certificates-heading" id="certificates" className="scroll-mt-24 space-y-4">
            <header>
                <h2 id="certificates-heading" className="font-display text-gm-ink text-2xl leading-tight">
                    {t("achievements.certs.title")}
                </h2>
                <p className="text-gm-ink-soft mt-2 max-w-[42rem] leading-relaxed text-pretty">
                    {t("achievements.certs.lead")}
                </p>
            </header>
            <ul className="space-y-4">
                {certificates.map(certificate => (
                    <CourseCertificate key={certificate.course.id} certificate={certificate} />
                ))}
            </ul>
        </section>
    );
}

function CourseCertificate({ certificate }: { certificate: Certificate }) {
    const { t, pick } = useI18n();
    const progress = useProgress();
    const hydrated = useHydrated();
    const [open, setOpen] = useState(false);
    const { course, levelsDone, levelsTotal, earned, examPending, levelsComplete } = certificate;
    const percent = levelsTotal > 0 ? Math.round((levelsDone / levelsTotal) * 100) : 0;
    const nextLevel = hydrated ? courseLevels(course).find(entry => !progress.levels[entry.level.id]) : undefined;
    // A locked course opens on the course map, which says what unlocks it and offers to start early;
    // its first level would only show a lock.
    const courseOpen = hydrated && isCourseUnlocked(progress, course);
    const panelId = `certificate-panel-${course.id}`;

    const Icon = earned ? Award : examPending ? GraduationCap : Lock;

    return (
        <li
            data-testid={`certificate-${course.id}`}
            data-earned={earned}
            className={`sheet overflow-hidden ${earned ? "shadow-[0_6px_0_var(--color-gm-lime)]" : "shadow-[0_6px_0_var(--color-gm-line)]"}`}>
            <div className="flex flex-wrap items-start gap-x-4 gap-y-3 p-4 sm:p-5">
                <span
                    className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-[6px] border-2 ${
                        earned
                            ? "border-gm-gold-edge bg-gm-gold text-gm-void"
                            : examPending
                              ? "border-gm-cyan bg-gm-void text-gm-cyan"
                              : "border-gm-line bg-gm-void text-gm-ink-dim"
                    }`}
                    aria-hidden="true">
                    <Icon className="h-5 w-5" />
                </span>
                <div className="min-w-0 flex-1 basis-[16rem]">
                    <h3 className="text-gm-ink font-semibold">{pick(certificateTitle(course))}</h3>
                    <p className="text-gm-ink-soft mt-0.5 text-sm">
                        {earned
                            ? t("achievements.certs.earned")
                            : examPending
                              ? t("achievements.certs.pending")
                              : t("achievements.certs.open")}
                    </p>
                    <div className="mt-2 flex items-center gap-2">
                        <span
                            className="bg-gm-void border-gm-line block h-2 max-w-72 flex-1 overflow-hidden rounded-full border"
                            role="progressbar"
                            aria-valuemin={0}
                            aria-valuemax={levelsTotal}
                            aria-valuenow={levelsDone}
                            aria-label={pick(certificateTitle(course))}>
                            <span
                                className={`block h-full ${levelsComplete ? "bg-gm-lime" : "bg-gm-cyan"}`}
                                style={{ width: `${percent}%` }}
                            />
                        </span>
                        <span className="text-gm-ink-dim text-xs tabular-nums">
                            {t("achievements.certs.levels", { done: levelsDone, total: levelsTotal })}
                        </span>
                    </div>
                    {earned && !levelsComplete && nextLevel && (
                        <p className="text-gm-ink-soft mt-2 text-sm">
                            <Sparkles className="text-gm-cyan me-1 inline h-4 w-4 align-[-3px]" aria-hidden="true" />
                            {t("achievements.certs.newLevels", { count: levelsTotal - levelsDone })}
                        </p>
                    )}
                </div>
                <div className="flex shrink-0 flex-wrap gap-2">
                    {earned ? (
                        <button
                            type="button"
                            aria-expanded={open}
                            aria-controls={panelId}
                            onClick={() => setOpen(value => !value)}
                            className="btn-arcade btn-arcade-lime btn-arcade-sm">
                            <Award className="h-4 w-4" aria-hidden="true" />
                            {open ? t("achievements.certs.hide") : t("achievements.certs.show")}
                            <ChevronDown
                                className={`h-4 w-4 transition-transform ${open ? "rotate-180" : ""}`}
                                aria-hidden="true"
                            />
                        </button>
                    ) : examPending ? (
                        <Link href={examPath(course.id)} className="btn-arcade btn-arcade-lime btn-arcade-sm">
                            <GraduationCap className="h-4 w-4" aria-hidden="true" />
                            {t("achievements.certs.exam")}
                        </Link>
                    ) : null}
                    {nextLevel && (!earned || !levelsComplete) && (
                        <Link
                            href={courseOpen ? `/levels/${nextLevel.level.id}/` : coursePath(course.id)}
                            className="btn-arcade btn-arcade-night btn-arcade-sm">
                            {courseOpen ? (
                                <Play className="h-4 w-4 fill-current rtl:rotate-180" aria-hidden="true" />
                            ) : (
                                <Lock className="h-4 w-4" aria-hidden="true" />
                            )}
                            {!courseOpen
                                ? t("achievements.certs.locked")
                                : levelsDone === 0
                                  ? t("achievements.certs.start")
                                  : t("achievements.certs.continue")}
                        </Link>
                    )}
                </div>
            </div>
            {earned && open && (
                <div id={panelId} className="border-gm-line border-t-2 p-3 sm:p-4">
                    <CertificatePanel certificate={certificate} />
                </div>
            )}
        </li>
    );
}
