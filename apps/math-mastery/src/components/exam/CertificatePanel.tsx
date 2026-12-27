"use client";

import type { CourseCertificate } from "@mastery/app";
import { textDirection } from "@mastery/i18n/languages";
import { Download, Printer } from "lucide-react";
import { useEffect, useMemo, useState } from "react";

import { useI18n } from "~/contexts/LanguageContext";
import { CERTIFICATE_ISSUER, CERTIFICATE_NAME_KEY, certificateId, certificateSvg } from "~/lib/certificate";

/**
 * The certificate of a course: the learner types the name that goes on it (kept on this device only),
 * then downloads it as an image or prints it. It exists as an SVG string so all three show the same.
 */
export function CertificatePanel({
    certificate,
    courseTitle,
}: {
    certificate: CourseCertificate;
    courseTitle: string;
}) {
    const { t, language } = useI18n();
    const [name, setName] = useState("");

    useEffect(() => {
        try {
            setName(localStorage.getItem(CERTIFICATE_NAME_KEY) ?? "");
        } catch {
            // Storage blocked: the name lasts for this page.
        }
    }, []);

    const rename = (value: string) => {
        setName(value);
        try {
            localStorage.setItem(CERTIFICATE_NAME_KEY, value);
        } catch {
            // Same.
        }
    };

    const id = certificateId(certificate);
    const svg = useMemo(
        () =>
            certificateSvg({
                direction: textDirection(language),
                title: t("certificate.title"),
                awarded: t("certificate.awarded"),
                name: name.trim() || t("certificate.namePlaceholder"),
                forCompleting: t("certificate.for"),
                course: courseTitle,
                detail: t("certificate.detail", {
                    stars: certificate.stars,
                    max: certificate.maxStars,
                    exam: certificate.examPercent ?? 0,
                }),
                date: new Date(certificate.earnedAt).toLocaleDateString(language, { dateStyle: "long" }),
                id,
                footer: t("certificate.footer", { issuer: CERTIFICATE_ISSUER }),
            }),
        [certificate, courseTitle, id, language, name, t],
    );

    const download = () => {
        const url = URL.createObjectURL(new Blob([svg], { type: "image/svg+xml" }));
        const link = document.createElement("a");
        link.href = url;
        link.download = `math-mastery-${certificate.course}-certificate.svg`;
        link.click();
        URL.revokeObjectURL(url);
    };

    return (
        <section
            className="gm-panel flex flex-col gap-4 rounded-[1rem] p-4 sm:p-6"
            aria-labelledby="certificate-heading">
            <h2 id="certificate-heading" className="font-display text-gm-gold text-xl">
                {t("certificate.heading")}
            </h2>
            <label className="flex flex-col gap-1 text-sm">
                <span className="text-gm-ink-soft font-semibold">{t("certificate.nameLabel")}</span>
                <input
                    value={name}
                    maxLength={60}
                    dir="auto"
                    onChange={event => rename(event.target.value)}
                    autoComplete="name"
                    className="gm-field"
                />
                <span className="text-gm-ink-dim text-xs">{t("certificate.nameHint")}</span>
            </label>
            {/* The SVG is built from escaped text of this app, so inserting it as markup is safe. */}
            <div
                className="certificate-print border-gm-line overflow-hidden rounded-lg border-2 [&>svg]:h-auto [&>svg]:w-full"
                dangerouslySetInnerHTML={{ __html: svg }}
            />
            <div className="flex flex-wrap gap-3">
                <button type="button" className="btn-arcade btn-arcade-lime" onClick={download}>
                    <Download className="h-4 w-4" aria-hidden="true" />
                    {t("certificate.download")}
                </button>
                <button type="button" className="btn-arcade btn-arcade-night" onClick={() => window.print()}>
                    <Printer className="h-4 w-4" aria-hidden="true" />
                    {t("certificate.print")}
                </button>
            </div>
        </section>
    );
}
