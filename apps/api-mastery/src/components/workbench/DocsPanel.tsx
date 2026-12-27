"use client";

import { textIn } from "@mastery/i18n/text";

import { AUTH_LABEL, DOCS, findDoc, type EndpointDoc } from "~/content/docs";
import { RichText } from "~/components/RichText";
import { useI18n } from "~/contexts/LanguageContext";
import { API_HOST } from "~/sim/http";

const IN_STYLE: Record<string, string> = {
    path: "text-gm-grape-hi",
    query: "text-gm-cyan",
    header: "text-gm-gold",
    body: "text-gm-lime",
    form: "text-gm-lime",
};

function statusTone(status: number): string {
    if (status >= 500) return "text-gm-coral";
    if (status >= 400) return "text-gm-gold";
    if (status >= 300) return "text-gm-cyan";
    return "text-gm-lime";
}

function DocCard({ doc, open }: { doc: EndpointDoc; open: boolean }) {
    const { t, pick, language } = useI18n();
    return (
        <details open={open} className="bg-gm-deep border-gm-line group rounded-xl border-2">
            <summary
                dir="ltr"
                className="focus-visible:outline-gm-cyan flex min-h-11 cursor-pointer list-none flex-wrap items-center gap-x-3 gap-y-1 rounded-xl px-3 py-2 focus-visible:outline-3 focus-visible:-outline-offset-2">
                <span className="text-gm-cyan font-[family-name:var(--font-code)] text-xs font-bold">{doc.method}</span>
                <span className="text-gm-ink font-[family-name:var(--font-code)] text-xs [overflow-wrap:anywhere]">{doc.path}</span>
                {doc.auth && <span className="bg-gm-void text-gm-gold rounded-full px-2 py-0.5 text-[0.7rem] font-bold"><bdi>{t(`docs.auth.${doc.auth}`)}</bdi></span>}
            </summary>
            <div className="grid gap-3 px-3 pt-1 pb-3 text-sm">
                <p className="text-gm-ink">{pick(doc.summary)}</p>
                {doc.auth && <p className="text-gm-ink-dim text-xs">{pick(AUTH_LABEL[doc.auth])}</p>}
                {doc.params && doc.params.length > 0 && (
                    <div>
                        <h3 className="text-gm-ink-dim text-xs font-bold tracking-wide uppercase">{t("docs.params")}</h3>
                        <dl className="mt-1 grid gap-1.5">
                            {doc.params.map((param, index) => (
                                <div key={index} className="grid gap-x-3 sm:grid-cols-[minmax(8rem,12rem)_1fr]">
                                    <dt className="text-xs">
                                        <bdi className="text-gm-ink me-1 font-[family-name:var(--font-code)] font-bold [overflow-wrap:anywhere]">{textIn(param.name, language)}</bdi>{" "}
                                        <bdi className={`font-[family-name:var(--font-code)] ${IN_STYLE[param.in]}`}>{t(`docs.in.${param.in}`)}</bdi>
                                        {param.required && <span className="text-gm-coral"> *</span>}
                                    </dt>
                                    <dd className="text-gm-ink-soft text-xs leading-relaxed">{pick(param.text)}</dd>
                                </div>
                            ))}
                        </dl>
                    </div>
                )}
                {doc.example && (
                    <div>
                        <h3 className="text-gm-ink-dim text-xs font-bold tracking-wide uppercase">{t("docs.example")}</h3>
                        <pre className="bg-gm-void border-gm-line text-gm-ink mt-1 overflow-auto rounded-lg border-2 p-2 font-[family-name:var(--font-code)] text-xs whitespace-pre-wrap [overflow-wrap:anywhere]">
                            {doc.example}
                        </pre>
                    </div>
                )}
                <div>
                    <h3 className="text-gm-ink-dim text-xs font-bold tracking-wide uppercase">{t("docs.statuses")}</h3>
                    <ul className="mt-1 grid gap-1">
                        {doc.statuses.map(([status, text]) => (
                            <li key={status} className="flex gap-3 text-xs">
                                <span className={`w-9 shrink-0 font-[family-name:var(--font-code)] font-bold tabular-nums ${statusTone(status)}`}>{status}</span>
                                <span className="text-gm-ink-soft">{pick(text)}</span>
                            </li>
                        ))}
                    </ul>
                </div>
                {doc.note && (
                    <p className="text-gm-ink-soft text-xs leading-relaxed">
                        <RichText text={pick(doc.note)} />
                    </p>
                )}
            </div>
        </details>
    );
}

/** The API's reference, as a real API publishes it. A task opens only the entries it needs. */
export function DocsPanel({ ids, className = "" }: { ids?: readonly string[]; className?: string }) {
    const { t } = useI18n();
    const docs = ids ? ids.map(id => findDoc(id)).filter((doc): doc is EndpointDoc => Boolean(doc)) : DOCS;
    return (
        <section className={`gm-panel p-4 ${className}`} aria-label={t("docs.title")}>
            <h2 className="text-gm-ink-dim text-xs font-bold tracking-wide uppercase">{t("docs.title")}</h2>
            <p className="text-gm-ink-dim mt-1 text-xs">{API_HOST}</p>
            <div className="mt-3 grid gap-2">
                {docs.map((doc, index) => (
                    <DocCard key={doc.id} doc={doc} open={Boolean(ids) && index === 0} />
                ))}
            </div>
        </section>
    );
}
