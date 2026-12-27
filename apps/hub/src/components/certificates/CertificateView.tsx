"use client";

import { createCertificateClient, type PublicCertificate } from "@mastery/account/certificates";
import { useAccountServices } from "@mastery/account/services";
import { Button } from "@mastery/ui/button";
import { Award } from "lucide-react";
import { useEffect, useState } from "react";

import { useI18n } from "~/contexts/LanguageContext";
import { GAMES } from "~/lib/games";

import { CourseName } from "./CourseName";

/** /certificate?id=…: what a visitor of a shared link sees. */
export function CertificateView() {
    const { t, language } = useI18n();
    const baseUrl = useAccountServices().billing.baseUrl;
    const [certificate, setCertificate] = useState<PublicCertificate | "loading" | "gone" | "failed">("loading");

    useEffect(() => {
        const id = new URLSearchParams(window.location.search).get("id") ?? "";
        if (!id) {
            setCertificate("gone");
            return;
        }
        let live = true;
        void createCertificateClient({ baseUrl })
            .view(id)
            .then(result => {
                if (!live) return;
                if (result.ok) setCertificate(result);
                else setCertificate(result.status === 404 ? "gone" : "failed");
            });
        return () => {
            live = false;
        };
    }, [baseUrl]);

    if (typeof certificate === "string") {
        return (
            <p className="text-gm-ink-soft mx-auto max-w-2xl px-4 py-24 text-center" role="status">
                {t(
                    certificate === "loading"
                        ? "cert.loading"
                        : certificate === "gone"
                          ? "cert.public.gone"
                          : "cert.failed",
                )}
            </p>
        );
    }

    const game = GAMES.find(entry => entry.id === certificate.app);
    return (
        <div className="mx-auto max-w-2xl px-4 py-16 text-center sm:px-6">
            <article className="gm-panel border-gm-gold-edge space-y-5 px-6 py-10">
                <Award className="text-gm-gold mx-auto h-12 w-12" aria-hidden="true" />
                <p className="text-gm-gold text-xs font-bold tracking-wider uppercase">{t("cert.public.kicker")}</p>
                <div className="space-y-1">
                    <p className="text-gm-ink-dim text-sm">{t("cert.public.by")}</p>
                    <h1 className="font-display text-gm-ink text-[clamp(1.8rem,6vw,2.8rem)] leading-tight break-words">
                        {certificate.name ?? t("cert.public.anonymous")}
                    </h1>
                </div>
                <div className="space-y-1">
                    <p className="text-gm-ink-dim text-sm">{t("cert.public.course")}</p>
                    <p className="font-display text-gm-lime text-2xl">
                        <CourseName app={certificate.app} course={certificate.course} />
                    </p>
                    {certificate.issuedAt && (
                        <p className="text-gm-ink-soft text-sm">
                            {new Date(certificate.issuedAt).toLocaleDateString(language)}
                        </p>
                    )}
                </div>
                <p className="text-gm-ink-dim mx-auto max-w-[30rem] text-xs leading-relaxed">{t("cert.public.note")}</p>
            </article>
            {game && (
                <Button asChild className="mt-8">
                    <a href={game.path}>{t("cert.public.try", { game: game.name })}</a>
                </Button>
            )}
        </div>
    );
}
