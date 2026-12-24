"use client";

import { issuedDay, type CourseCertificate } from "@mastery/app/certificate";
import { localize } from "@mastery/app/registry";
import { textDirection } from "@mastery/i18n/languages";
import { Award, Download } from "lucide-react";
import { useEffect, useId, useMemo, useState } from "react";

import { frontendApp } from "~/app.config";
import { useI18n } from "~/contexts/LanguageContext";
import {
    canvasToBlob,
    certificateId,
    formatIsoDate,
    getIssued,
    issueCertificate,
    renderCertificate,
    type CertificateText,
} from "~/lib/certificate";

const PREVIEW_DELAY_MS = 300;

/**
 * The course certificate, once earned: a name field, a live preview and the PNG download. The
 * certificate is issued (its date fixed, so its ID stays the same) on the first download.
 */
export function CertificatePanel({ certificate }: { certificate: CourseCertificate }) {
    const { t, language } = useI18n();
    const nameId = useId();
    const course = frontendApp.findCourse(certificate.course)!;
    const [issued, setIssued] = useState(() => getIssued(course.id));
    const [name, setName] = useState(() => issued?.name ?? "");
    const [preview, setPreview] = useState<string>();
    const [failed, setFailed] = useState(false);
    const [busy, setBusy] = useState(false);

    const trimmed = name.trim();
    const date = issued?.date ?? formatIsoDate(new Date());
    const id = trimmed ? certificateId(trimmed, course.id, date) : "";
    const courseTitle = localize(course.title, language);

    const text = useMemo<CertificateText>(
        () => ({
            heading: t("cert.heading"),
            awarded: t("cert.awarded"),
            name: trimmed,
            body: t("cert.body"),
            course: courseTitle,
            result:
                certificate.examPercent !== null
                    ? t("cert.result", {
                          percent: certificate.examPercent,
                          stars: certificate.stars,
                          max: certificate.maxStars,
                      })
                    : t("cert.resultNoExam", { stars: certificate.stars, max: certificate.maxStars }),
            dateLine: t("cert.date", { date: issuedDay(date, language) }),
            idLine: t("cert.id", { id }),
            footer: "devmastery.org/frontend",
            direction: textDirection(language),
        }),
        [t, trimmed, courseTitle, certificate, date, id, language],
    );

    // The preview follows the name, a moment after typing stops.
    useEffect(() => {
        if (!text.name) {
            setPreview(undefined);
            return;
        }
        let cancelled = false;
        const timer = window.setTimeout(() => {
            renderCertificate(text).then(
                canvas => {
                    if (!cancelled) {
                        setPreview(canvas.toDataURL("image/png"));
                        setFailed(false);
                    }
                },
                () => !cancelled && setFailed(true),
            );
        }, PREVIEW_DELAY_MS);
        return () => {
            cancelled = true;
            window.clearTimeout(timer);
        };
    }, [text]);

    const download = async () => {
        if (!trimmed || busy) return;
        setBusy(true);
        try {
            const entry = issueCertificate(course.id, trimmed);
            setIssued(entry);
            const finalText = {
                ...text,
                dateLine: t("cert.date", { date: issuedDay(entry.date, language) }),
                idLine: t("cert.id", { id: certificateId(trimmed, course.id, entry.date) }),
            };
            const url = URL.createObjectURL(await canvasToBlob(await renderCertificate(finalText)));
            const link = document.createElement("a");
            link.href = url;
            link.download = `frontend-mastery-certificate-${course.id}.png`;
            link.click();
            window.setTimeout(() => URL.revokeObjectURL(url), 1000);
            setFailed(false);
        } catch {
            setFailed(true);
        } finally {
            setBusy(false);
        }
    };

    return (
        <section
            className="gm-panel grid gap-5 p-4 sm:p-5 lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)]"
            aria-label={t("cert.title")}>
            <div className="min-w-0">
                <h2 className="font-display text-gm-gold flex items-center gap-2 text-xl">
                    <Award className="h-5 w-5" aria-hidden="true" />
                    {t("cert.title")}
                </h2>
                <p className="text-gm-ink-soft mt-2 max-w-[52ch] text-sm leading-relaxed">{t("cert.lead")}</p>
                <label htmlFor={nameId} className="text-gm-ink mt-4 block text-sm font-semibold">
                    {t("cert.name")}
                </label>
                <input
                    id={nameId}
                    type="text"
                    dir="auto"
                    value={name}
                    maxLength={60}
                    autoComplete="name"
                    onChange={event => setName(event.target.value)}
                    className="border-gm-line bg-gm-void text-gm-ink focus-visible:outline-gm-cyan mt-1.5 min-h-11 w-full rounded-[6px] border-2 px-3 text-base focus-visible:outline-3 focus-visible:outline-offset-2"
                />
                {issued && trimmed && (
                    <p className="text-gm-ink-dim mt-2 [font-family:var(--font-code)] text-xs break-words">
                        {t("cert.issuedOn", { date: issuedDay(issued.date, language), id })}
                    </p>
                )}
                <button
                    type="button"
                    onClick={() => void download()}
                    disabled={!trimmed || busy}
                    className="btn-arcade btn-arcade-lime btn-arcade-sm mt-4 disabled:cursor-not-allowed disabled:opacity-50">
                    <Download className="h-4 w-4" aria-hidden="true" />
                    {t("cert.download")}
                </button>
                {failed && (
                    <p role="alert" className="text-gm-coral mt-3 text-sm">
                        {t("cert.failed")}
                    </p>
                )}
            </div>
            <div className="border-gm-line bg-gm-gutter flex aspect-[2000/1414] min-w-0 items-center justify-center overflow-hidden rounded-[8px] border-2">
                {preview ? (
                    // eslint-disable-next-line @next/next/no-img-element -- a data URL made on this device
                    <img src={preview} alt={t("cert.preview")} className="h-full w-full object-contain" />
                ) : (
                    <Award className="text-gm-ink-dim h-12 w-12" aria-hidden="true" />
                )}
            </div>
        </section>
    );
}
