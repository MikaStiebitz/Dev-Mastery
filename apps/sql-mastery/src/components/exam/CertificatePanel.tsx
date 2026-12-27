"use client";

import { issuedDay } from "@mastery/app/certificate";
import { Award, Download, Linkedin } from "lucide-react";
import { useEffect, useId, useMemo, useState } from "react";

import { useI18n, useLanguage } from "~/contexts/LanguageContext";
import {
    canvasToBlob,
    certificateFacts,
    certificateText,
    certificateTitle,
    formatIsoDate,
    getCertificateId,
    getIssued,
    getLinkedInAddToProfileUrl,
    issueCertificate,
    issueDate,
    renderCertificate,
    type Certificate,
} from "~/lib/certificate";
import type { CertificateShareCard } from "~/lib/share/kinds";

import { SqlShareTrigger } from "../share/ShareButtons";
import { Sheet } from "../sheet/Sheet";

const PREVIEW_DELAY_MS = 300;

/**
 * The course certificate, once earned: a name field, a live preview, the PNG download and
 * LinkedIn's "Add to profile". The certificate is issued (its date fixed, so its ID stays the same)
 * on the first download or the first export from the share dialog.
 */
export function CertificatePanel({ certificate }: { certificate: Certificate }) {
    const { t, pick, language } = useI18n();
    const nameId = useId();
    const courseId = certificate.course.id;
    const [issued, setIssued] = useState(() => getIssued(courseId));
    const [name, setName] = useState(() => issued?.name ?? "");
    const [preview, setPreview] = useState<string>();
    const [failed, setFailed] = useState(false);
    const [busy, setBusy] = useState(false);

    const { t: rawT } = useLanguage();
    const issuedDate = issued?.date ?? formatIsoDate(new Date());
    const issuedAt = issueDate(issuedDate);
    const trimmed = name.trim();
    const certId = trimmed ? getCertificateId(trimmed, courseId, issuedAt) : "";
    const title = pick(certificateTitle(certificate.course));

    const text = useMemo(
        () => certificateText(certificateFacts(certificate, trimmed, issuedDate), rawT, language),
        [certificate, trimmed, issuedDate, rawT, language],
    );

    const shareCard = (date: string): CertificateShareCard => ({
        ...certificateFacts(certificate, trimmed, date),
        kind: "certificate",
        courseName: title,
    });
    // Sharing the certificate image issues it, like a download: the name is locked from then on.
    const commitShare = () => {
        const entry = issueCertificate(courseId, trimmed);
        setIssued(entry);
        return shareCard(entry.date);
    };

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
            const entry = issueCertificate(courseId, trimmed);
            setIssued(entry);
            const canvas = await renderCertificate(
                certificateText(certificateFacts(certificate, trimmed, entry.date), rawT, language),
            );
            const url = URL.createObjectURL(await canvasToBlob(canvas));
            const link = document.createElement("a");
            link.href = url;
            link.download = `sql-mastery-certificate-${courseId}.png`;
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
        <Sheet
            as="section"
            label={t("cert.title")}
            tab={
                <>
                    <Award className="h-3.5 w-3.5" aria-hidden="true" />
                    {t("cert.title")}
                </>
            }
            title={title}
            className="overflow-hidden"
            bodyClassName="grid gap-5 p-4 sm:p-5 lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)]">
            <div className="min-w-0">
                <p className="text-gm-ink-soft max-w-[52ch] text-sm leading-relaxed">{t("cert.lead")}</p>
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
                    <p className="text-gm-ink-dim mt-2 [font-family:var(--font-code)] text-xs">
                        {t("cert.issuedOn", { date: issuedDay(issued.date, language), id: certId })}
                    </p>
                )}
                <div className="mt-4 flex flex-col gap-2 sm:flex-row sm:flex-wrap">
                    <button
                        type="button"
                        onClick={() => void download()}
                        disabled={!trimmed || busy}
                        className="btn-arcade btn-arcade-lime btn-arcade-sm disabled:cursor-not-allowed disabled:opacity-50">
                        <Download className="h-4 w-4" aria-hidden="true" />
                        {t("cert.download")}
                    </button>
                    {trimmed ? (
                        <a
                            href={getLinkedInAddToProfileUrl(title, certId, issuedAt)}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="btn-arcade btn-arcade-night btn-arcade-sm">
                            <Linkedin className="h-4 w-4" aria-hidden="true" />
                            {t("cert.linkedin")}
                        </a>
                    ) : null}
                    {trimmed ? (
                        <SqlShareTrigger
                            size="sm"
                            label={t("share.button.certificate")}
                            build={() => shareCard(issuedDate)}
                            commit={commitShare}
                        />
                    ) : null}
                </div>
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
        </Sheet>
    );
}
