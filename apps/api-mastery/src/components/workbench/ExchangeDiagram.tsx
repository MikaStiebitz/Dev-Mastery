"use client";

import { separator } from "@mastery/i18n/languages";
import { Laptop, Server } from "lucide-react";

import { useI18n } from "~/contexts/LanguageContext";
import { API_HOST, parseUrl, requestTarget, statusClass } from "~/sim/http";
import type { Exchange } from "~/sim/session";

import { STATUS_STYLE } from "./status";

/**
 * The exchange as a picture: the client on the left, the server on the right, the request going
 * out and the answer coming back. It is the same information as the response panel, but shaped like
 * what happens, which is what a learner has to hold in their head. The arrows point the same way in a
 * right-to-left page, so the picture does not mirror.
 */
export function ExchangeDiagram({ exchange }: { exchange: Exchange | null }) {
    const { t, language } = useI18n();
    if (!exchange) return null;
    const { request, response } = exchange;
    const kind = statusClass(response.status, response.networkError);
    const style = STATUS_STYLE[kind];
    const body = request.body.trim();
    const headers = Object.keys(request.headers).length;
    return (
        <figure className="gm-panel p-4" aria-label={t("diagram.title")}>
            <figcaption className="text-gm-ink-dim text-xs font-bold tracking-wide uppercase">{t("diagram.title")}</figcaption>
            <div dir="ltr" className="mt-3 grid grid-cols-[auto_1fr_auto] items-center gap-x-3 gap-y-2">
                <span className="border-gm-cyan-edge bg-gm-cyan text-gm-void flex h-11 w-11 items-center justify-center rounded-[0.8rem] border-2" title={t("diagram.client")}>
                    <Laptop className="h-5 w-5" aria-hidden="true" />
                </span>
                <span aria-hidden="true" className="text-gm-line text-center text-xs">
                    ·········
                </span>
                <span className="border-gm-grape-hi bg-gm-grape text-gm-ink flex h-11 w-11 items-center justify-center rounded-[0.8rem] border-2" title={t("diagram.server")}>
                    <Server className="h-5 w-5" aria-hidden="true" />
                </span>

                <bdi className="text-gm-ink-dim text-xs font-bold">{t("diagram.client")}</bdi>
                <span />
                <bdi className="text-gm-ink-dim text-right text-xs font-bold">{t("diagram.server")}</bdi>
            </div>

            <ol dir="ltr" className="mt-3 grid gap-3">
                <li className="grid gap-1">
                    <span className="text-gm-ink-dim text-xs font-bold">
                        <bdi>{t("diagram.request")}</bdi>
                    </span>
                    <span className="flex items-center gap-2">
                        <span className="bg-gm-deep border-gm-line text-gm-ink min-w-0 flex-1 rounded-xl border-2 px-3 py-2 font-[family-name:var(--font-code)] text-xs [overflow-wrap:anywhere]">
                            <strong className="text-gm-cyan">{request.method}</strong> {requestTarget(request.url)}
                            {body && (
                                <span className="text-gm-ink-dim">
                                    {" "}
                                    · <bdi>{t("diagram.withBody")}</bdi>
                                </span>
                            )}
                        </span>
                        <span className="text-gm-cyan text-lg" aria-hidden="true">
                            →
                        </span>
                    </span>
                    <span className="text-gm-ink-dim ps-1 text-[0.7rem]">
                        <bdi>{t("diagram.to", { host: parseUrl(request.url).host || API_HOST })}</bdi>
                        {separator(language)}
                        <bdi>{headers === 1 ? t("diagram.headersOne") : t("diagram.headers", { count: headers })}</bdi>
                    </span>
                </li>
                <li className="grid gap-1">
                    <span className="text-gm-ink-dim text-xs font-bold">
                        <bdi>{t("diagram.response")}</bdi>
                    </span>
                    <span className="flex items-center gap-2">
                        <span className={`text-lg ${style.text}`} aria-hidden="true">
                            ←
                        </span>
                        <span className={`min-w-0 flex-1 rounded-xl border-2 px-3 py-2 text-sm font-bold ${style.chip}`}>
                            <bdi>{response.networkError ? t("response.networkError") : `${response.status} ${response.statusText}`}</bdi>
                        </span>
                    </span>
                    <span className="text-gm-ink-dim ps-7 text-[0.7rem]">
                        <bdi>{t(style.key)}</bdi>
                    </span>
                </li>
            </ol>
        </figure>
    );
}
