"use client";

import { CornerDownRight } from "lucide-react";
import { useState } from "react";

import { useI18n } from "~/contexts/LanguageContext";
import { prettyJson } from "~/lib/draft";
import { API_HOST, byteLength, statusClass, toRawResponse, canonicalHeader, isJsonContentType } from "~/sim/http";
import type { Exchange } from "~/sim/session";

import { formatBytes, STATUS_STYLE } from "./status";
import { TabBar } from "./Tabs";

type ResponseTab = "body" | "headers" | "raw";

const codeBlock =
    "bg-gm-void border-gm-line text-gm-ink max-h-80 overflow-auto rounded-xl border-2 p-3 font-[family-name:var(--font-code)] text-[0.8rem] leading-relaxed whitespace-pre-wrap [overflow-wrap:anywhere]";

/** The answer: status, size and time, then the body, the headers or the raw text. */
export function ResponsePanel({ exchange, onFollow }: { exchange: Exchange | null; onFollow?: (location: string) => void }) {
    const { t, num } = useI18n();
    const [tab, setTab] = useState<ResponseTab>("body");

    if (!exchange) {
        return (
            <section className="gm-panel p-4" aria-label={t("response.title")}>
                <h2 className="text-gm-ink-dim text-xs font-bold tracking-wide uppercase">{t("response.title")}</h2>
                <p className="text-gm-ink-soft mt-3 text-sm">{t("response.empty")}</p>
            </section>
        );
    }

    const { response } = exchange;
    const kind = statusClass(response.status, response.networkError);
    const style = STATUS_STYLE[kind];
    const location = response.headers["location"];
    const isJson = isJsonContentType(response.headers["content-type"]);
    const body = isJson ? prettyJson(response.body) : response.body;
    const size = byteLength(response.body);
    const tabs = [
        { id: "body" as const, label: t("response.tab.body") },
        { id: "headers" as const, label: `${t("response.tab.headers")} (${num(Object.keys(response.headers).length)})` },
        { id: "raw" as const, label: t("response.tab.raw") },
    ];

    return (
        <section className="gm-panel p-4" aria-label={t("response.title")}>
            <h2 className="sr-only">{t("response.title")}</h2>
            <div className="flex flex-wrap items-center gap-x-3 gap-y-2" role="status" aria-live="polite">
                <span dir="auto" className={`inline-flex min-h-8 items-center rounded-2xl border-2 px-3 py-0.5 text-sm font-bold tabular-nums ${style.chip}`}>
                    {response.networkError ? t("response.networkError") : `${response.status} ${response.statusText}`}
                </span>
                <span className={`text-xs font-bold ${style.text}`}>{t(style.key)}</span>
                {!response.networkError && (
                    <span dir="ltr" className="text-gm-ink-dim text-xs tabular-nums">
                        {formatBytes(size)} · {exchange.ms} ms
                    </span>
                )}
                <span className="text-gm-ink-dim ms-auto font-[family-name:var(--font-code)] text-xs [overflow-wrap:anywhere]">
                    {exchange.method} {exchange.path}
                </span>
            </div>

            {kind === "redirect" && location && (
                <div className="bg-gm-deep border-gm-cyan-edge mt-3 flex flex-wrap items-center gap-3 rounded-xl border-2 px-3 py-2 text-sm">
                    <span className="text-gm-ink">
                        {t("response.redirect")} <code className="text-gm-cyan font-[family-name:var(--font-code)]">{location}</code>
                    </span>
                    {onFollow && (
                        <button type="button" onClick={() => onFollow(location)} className="btn-arcade btn-arcade-cyan btn-arcade-sm">
                            <CornerDownRight className="h-4 w-4" aria-hidden="true" />
                            {t("response.follow")}
                        </button>
                    )}
                </div>
            )}

            <TabBar tabs={tabs} value={tab} onChange={setTab} label={t("response.title")} className="mt-3" />
            <div role="tabpanel" className="mt-3">
                {response.networkError && tab !== "headers" && (
                    <pre className={`${codeBlock} ${tab === "body" ? "text-gm-coral" : ""}`}>
                        {response.networkError}
                        <span dir="auto" className="block">
                            {t("response.networkHint", { host: API_HOST })}
                        </span>
                    </pre>
                )}
                {tab === "body" &&
                    !response.networkError &&
                    (body ? (
                        <pre className={codeBlock}>{body}</pre>
                    ) : (
                        <p className="text-gm-ink-dim text-sm">{t("response.noBody")}</p>
                    ))}
                {tab === "headers" &&
                    (Object.keys(response.headers).length === 0 ? (
                        <p className="text-gm-ink-dim text-sm">{t("response.noHeaders")}</p>
                    ) : (
                        <dl dir="ltr" className="bg-gm-void border-gm-line max-h-80 overflow-auto rounded-xl border-2 p-3 font-[family-name:var(--font-code)] text-[0.8rem] leading-relaxed">
                            {Object.entries(response.headers).map(([name, value]) => (
                                <div key={name} className="grid gap-x-3 sm:grid-cols-[minmax(9rem,max-content)_1fr]">
                                    <dt className="text-gm-cyan font-bold">{canonicalHeader(name)}</dt>
                                    <dd className="text-gm-ink [overflow-wrap:anywhere]">{value}</dd>
                                </div>
                            ))}
                        </dl>
                    ))}
                {tab === "raw" && !response.networkError && <pre className={codeBlock}>{toRawResponse(response)}</pre>}
            </div>
        </section>
    );
}
