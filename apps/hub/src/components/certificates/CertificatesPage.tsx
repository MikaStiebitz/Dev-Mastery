"use client";

import { createCertificateClient, type EarnedCertificate } from "@mastery/account/certificates";
import type { ApiResult } from "@mastery/account/client";
import { useAccountServices } from "@mastery/account/services";
import { withoutMarks } from "@mastery/i18n/bidi";
import { Button } from "@mastery/ui/button";
import { ArrowLeft, Award, Gem } from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";

import { useAccountDialog } from "~/components/account/AccountDialog";
import { useI18n } from "~/contexts/LanguageContext";
import { courseLabel, linkedInAddUrl } from "~/lib/certificates";

import { CourseName } from "./CourseName";

type State = { pro: boolean; certificates: EarnedCertificate[] } | "loading" | "failed";

function PublicPage({
    certificate,
    label,
    onChange,
}: {
    certificate: EarnedCertificate;
    label: string;
    onChange(): Promise<void>;
}) {
    const { t } = useI18n();
    const services = useAccountServices();
    const client = useMemo(
        () => createCertificateClient({ baseUrl: services.billing.baseUrl }),
        [services.billing.baseUrl],
    );
    const [name, setName] = useState(certificate.share?.name ?? "");
    const [error, setError] = useState<"cert.name.bad" | "cert.failed" | null>(null);
    const [busy, setBusy] = useState(false);
    const [copied, setCopied] = useState(false);
    const share = certificate.share;
    const url = share ? `${window.location.origin}/certificate/?id=${share.id}` : "";
    const key = { app: certificate.app, course: certificate.course };
    const inputId = `name-${certificate.app}-${certificate.course}`;

    const run = async (action: (token: string) => Promise<ApiResult<unknown>>) => {
        setBusy(true);
        setError(null);
        setCopied(false);
        const result = await services.authed(action);
        if (result.ok) await onChange();
        else setError(result.code === "bad_name" ? "cert.name.bad" : "cert.failed");
        setBusy(false);
    };
    const publish = () => run(token => client.publish(token, { ...key, name }));

    return (
        <div className="space-y-3">
            {share && (
                <p className="text-sm break-all">
                    <a href={url} className="text-gm-lime font-semibold underline underline-offset-4">
                        {url}
                    </a>
                </p>
            )}
            <div className="space-y-1.5">
                <label htmlFor={inputId} className="text-gm-ink block text-sm font-semibold">
                    {t("cert.name.label")}
                </label>
                <input
                    id={inputId}
                    value={name}
                    maxLength={60}
                    autoComplete="name"
                    aria-describedby={`${inputId}-help`}
                    onChange={event => setName(event.target.value)}
                    className="border-gm-line bg-gm-deep text-gm-ink focus-visible:outline-gm-cyan w-full max-w-sm rounded-xl border-2 px-3 py-2 text-sm focus-visible:outline-3"
                />
                <p id={`${inputId}-help`} className="text-gm-ink-dim text-xs">
                    {t("cert.name.help")}
                </p>
            </div>
            {error && (
                <p className="text-gm-coral text-sm" role="alert">
                    {t(error)}
                </p>
            )}
            <div className="flex flex-wrap gap-3">
                {share ? (
                    <>
                        <Button asChild>
                            <a
                                href={linkedInAddUrl({
                                    name: withoutMarks(label),
                                    issuedAt: certificate.issuedAt,
                                    url,
                                    id: share.id,
                                })}
                                target="_blank"
                                rel="noopener noreferrer">
                                {t("cert.linkedin")}
                            </a>
                        </Button>
                        <Button
                            type="button"
                            variant="outline"
                            onClick={() => {
                                void navigator.clipboard?.writeText(url).then(() => setCopied(true));
                            }}>
                            {t(copied ? "cert.copied" : "cert.copy")}
                        </Button>
                        <Button type="button" variant="outline" disabled={busy} onClick={() => void publish()}>
                            {t("cert.name.save")}
                        </Button>
                        <Button
                            type="button"
                            variant="ghost"
                            disabled={busy}
                            onClick={() => void run(token => client.unpublish(token, key))}>
                            {t("cert.delete")}
                        </Button>
                    </>
                ) : (
                    <Button type="button" disabled={busy} onClick={() => void publish()}>
                        {t("cert.publish")}
                    </Button>
                )}
            </div>
        </div>
    );
}

/** /certificates: what the account has earned, and the public page of each (Pro). */
export function CertificatesPage() {
    const { t, language } = useI18n();
    const services = useAccountServices();
    const dialog = useAccountDialog();
    const [state, setState] = useState<State>("loading");
    const { authed, signedIn } = services;
    const baseUrl = services.billing.baseUrl;

    const load = useCallback(async () => {
        const result = await authed(token => createCertificateClient({ baseUrl }).list(token));
        setState(result.ok ? { pro: result.pro, certificates: result.certificates } : "failed");
        // `authed` is new on every render of the provider; the session is what matters.
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [baseUrl, signedIn]);

    useEffect(() => {
        setState("loading");
        if (signedIn) void load();
    }, [signedIn, load]);

    const list = typeof state === "object" ? state : null;

    return (
        <div className="mx-auto max-w-3xl px-4 pt-10 pb-24 sm:px-6 sm:pt-14">
            <Link
                href="/"
                className="text-gm-ink-soft hover:text-gm-ink focus-visible:outline-gm-cyan inline-flex items-center gap-2 rounded-lg text-sm font-semibold focus-visible:outline-3 focus-visible:outline-offset-4">
                <ArrowLeft className="h-4 w-4 rtl:rotate-180" aria-hidden="true" />
                {t("progress.page.back")}
            </Link>
            <h1 className="font-display text-gm-ink mt-5 text-[clamp(2rem,6vw,3.2rem)] leading-[1.05] text-balance">
                {t("cert.page.title")}
            </h1>
            <p className="text-gm-ink-soft mt-4 text-lg leading-relaxed text-pretty">{t("cert.page.lede")}</p>

            {!signedIn ? (
                <div className="gm-panel mt-8 space-y-4 p-6">
                    <p className="text-gm-ink">{t("cert.signIn")}</p>
                    {dialog && (
                        <Button type="button" onClick={dialog.openAccount}>
                            {t("cert.signIn.button")}
                        </Button>
                    )}
                </div>
            ) : !list ? (
                <p className="text-gm-ink-dim mt-8" role="status">
                    {t(state === "failed" ? "cert.failed" : "cert.loading")}
                </p>
            ) : list.certificates.length === 0 ? (
                <p className="gm-panel text-gm-ink-soft mt-8 p-6 leading-relaxed">{t("cert.empty")}</p>
            ) : (
                <ul className="mt-8 space-y-5">
                    {list.certificates.map(certificate => {
                        const label = courseLabel(certificate.app, certificate.course, t);
                        return (
                            <li key={`${certificate.app}/${certificate.course}`} className="gm-panel space-y-4 p-5">
                                <div className="flex items-start gap-3">
                                    <Award className="text-gm-gold mt-1 h-5 w-5 shrink-0" aria-hidden="true" />
                                    <div>
                                        <h2 className="font-display text-gm-ink text-lg leading-tight">
                                            <CourseName app={certificate.app} course={certificate.course} />
                                        </h2>
                                        {certificate.issuedAt && (
                                            <p className="text-gm-ink-dim text-sm">
                                                {t("cert.earned", {
                                                    date: new Date(certificate.issuedAt).toLocaleDateString(language),
                                                })}
                                            </p>
                                        )}
                                    </div>
                                </div>
                                {/* A page that exists can be deleted even without Pro. */}
                                {list.pro || certificate.share ? (
                                    <PublicPage certificate={certificate} label={label} onChange={load} />
                                ) : (
                                    <div className="flex flex-wrap items-center gap-3">
                                        <p className="text-gm-ink-soft text-sm">{t("cert.pro")}</p>
                                        <Button asChild>
                                            <a href="/pro/">
                                                <Gem className="h-4 w-4" aria-hidden="true" />
                                                {t("cert.pro.button")}
                                            </a>
                                        </Button>
                                    </div>
                                )}
                            </li>
                        );
                    })}
                </ul>
            )}
            <p className="text-gm-ink-dim mt-8 text-xs leading-relaxed">{t("cert.note")}</p>
        </div>
    );
}
