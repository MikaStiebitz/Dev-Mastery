"use client";

import { achievementStates } from "@mastery/app/achievements";
import { certificates, type CourseCertificate } from "@mastery/app/certificate";
import { withoutMarks } from "@mastery/i18n/bidi";
import { Award, Check, Lock, Printer, Share2, Trophy } from "lucide-react";
import { useState } from "react";

import { terminalApp } from "~/app.config";
import { PageLayout } from "~/components/layout/PageLayout";
import { useI18n } from "~/contexts/LanguageContext";
import { useProgress } from "~/lib/progress";

function CertificateCard({ certificate }: { certificate: CourseCertificate }) {
    const { t, pick, language } = useI18n();
    const [copied, setCopied] = useState(false);
    const course = terminalApp.courses.find(entry => entry.id === certificate.course);
    if (!course) return null;
    const title = pick(course.title);
    const date = new Date(certificate.earnedAt).toLocaleDateString(language, { year: "numeric", month: "long", day: "numeric" });
    const text = withoutMarks(t("certificates.shareText", { course: title }));

    async function share() {
        if (navigator.share) {
            try {
                await navigator.share({ title: "Terminal Mastery", text, url: window.location.origin + window.location.pathname });
            } catch {
                /* the learner closed the sheet */
            }
        } else {
            try {
                await navigator.clipboard.writeText(`${text} ${window.location.href}`);
                setCopied(true);
                window.setTimeout(() => setCopied(false), 1500);
            } catch {
                /* the browser refused the clipboard */
            }
        }
    }

    return (
        <article className="certificate border-gm-gold-edge bg-gm-panel relative overflow-hidden rounded-[1.25rem] border-4 p-6 text-center sm:p-8" aria-label={`${t("certificates.of")}: ${title}`}>
            <Award className="text-gm-gold mx-auto h-10 w-10" aria-hidden="true" />
            <p className="text-gm-ink-dim mt-2 text-xs font-bold tracking-widest uppercase">{t("certificates.of")}</p>
            <h3 lang="en" className="font-display text-gm-ink mt-1 text-2xl">Terminal Mastery</h3>
            <p className="text-gm-ink-soft mt-3">{t("certificates.awarded", { course: title })}</p>
            <p className="text-gm-gold mt-3 text-sm font-semibold">
                {certificate.examPercent !== null
                    ? t("certificates.score", { percent: certificate.examPercent, stars: certificate.stars, max: certificate.maxStars })
                    : t("certificates.stars", { stars: certificate.stars, max: certificate.maxStars })}
            </p>
            <p className="text-gm-ink-dim mt-1 text-sm">{date}</p>
            <div className="mt-5 flex flex-wrap items-center justify-center gap-2 print:hidden">
                <button type="button" onClick={() => window.print()} className="btn-arcade btn-arcade-night btn-arcade-sm">
                    <Printer className="h-4 w-4" aria-hidden="true" />
                    {t("certificates.print")}
                </button>
                <button type="button" onClick={() => void share()} className="btn-arcade btn-arcade-grape btn-arcade-sm">
                    {copied ? <Check className="h-4 w-4" aria-hidden="true" /> : <Share2 className="h-4 w-4" aria-hidden="true" />}
                    {copied ? t("cheat.copied") : t("certificates.share")}
                </button>
            </div>
        </article>
    );
}

export function AchievementsPage() {
    const { t, pick } = useI18n();
    const progress = useProgress();
    const states = achievementStates(terminalApp, progress);
    const earned = states.filter(state => state.earned).length;
    const owned = certificates(terminalApp, progress);

    return (
        <PageLayout>
            <div className="container mx-auto max-w-4xl px-4 py-8">
                <h1 className="font-display text-gm-ink text-3xl">{t("achievements.title")}</h1>
                <p className="text-gm-ink-soft mt-2">{t("achievements.earned", { earned, total: states.length })}</p>
                <ul className="mt-6 grid gap-3 sm:grid-cols-2" role="list">
                    {states.map(({ achievement, earned: isEarned }) => (
                        <li key={achievement.id} className={`gm-panel flex items-start gap-3 p-4 ${isEarned ? "" : "opacity-70"}`}>
                            <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full ${isEarned ? "bg-gm-gold text-gm-void" : "bg-gm-deep text-gm-ink-dim"}`}>
                                {isEarned ? <Trophy className="h-5 w-5" aria-hidden="true" /> : <Lock className="h-4 w-4" aria-hidden="true" />}
                            </span>
                            <div>
                                <h2 className="text-gm-ink font-semibold">{pick(achievement.title)}</h2>
                                <p className="text-gm-ink-soft text-sm">{pick(achievement.description)}</p>
                                {!isEarned ? <p className="text-gm-ink-dim mt-1 text-xs">{t("achievements.locked")}</p> : null}
                            </div>
                        </li>
                    ))}
                </ul>

                <section id="certificates" className="mt-12 scroll-mt-24" aria-labelledby="cert-title">
                    <h2 id="cert-title" className="font-display text-gm-ink text-2xl">
                        {t("certificates.title")}
                    </h2>
                    {owned.length === 0 ? (
                        <p className="text-gm-ink-soft mt-3">{t("certificates.none")}</p>
                    ) : (
                        <div className="mt-4 grid gap-4 md:grid-cols-2">
                            {owned.map(certificate => (
                                <CertificateCard key={certificate.course} certificate={certificate} />
                            ))}
                        </div>
                    )}
                </section>
            </div>
        </PageLayout>
    );
}
