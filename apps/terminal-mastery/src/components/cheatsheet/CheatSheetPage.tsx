"use client";

import { Check, Copy, Search } from "lucide-react";
import { useMemo, useState } from "react";

import { PageLayout } from "~/components/layout/PageLayout";
import { useI18n } from "~/contexts/LanguageContext";
import { COMMAND_DOCS, DOC_GROUPS, matchesDoc } from "~/content/commandDocs";

function CopyButton({ text }: { text: string }) {
    const { t } = useI18n();
    const [copied, setCopied] = useState(false);
    return (
        <button
            type="button"
            onClick={() => {
                navigator.clipboard?.writeText(text).then(
                    () => {
                        setCopied(true);
                        window.setTimeout(() => setCopied(false), 1500);
                    },
                    () => undefined, // the browser refused the clipboard
                );
            }}
            className="text-gm-ink-dim hover:text-gm-ink focus-visible:outline-gm-cyan inline-flex min-h-10 min-w-10 shrink-0 cursor-pointer items-center justify-center gap-1 rounded-lg px-2 text-xs font-semibold focus-visible:outline-3 focus-visible:outline-offset-2"
            aria-label={`${t("cheat.copy")}: ${text}`}>
            {copied ? <Check className="h-3.5 w-3.5" aria-hidden="true" /> : <Copy className="h-3.5 w-3.5" aria-hidden="true" />}
            {copied ? t("cheat.copied") : t("cheat.copy")}
        </button>
    );
}

export function CheatSheetPage() {
    const { t, pick, language } = useI18n();
    const [query, setQuery] = useState("");

    const groups = useMemo(() => {
        return DOC_GROUPS.map(group => ({
            group,
            docs: COMMAND_DOCS.filter(doc => doc.group === group.id && matchesDoc(doc, query, language)),
        })).filter(entry => entry.docs.length > 0);
    }, [query, language]);

    return (
        <PageLayout>
            <div className="container mx-auto max-w-5xl px-4 py-8">
                <h1 className="font-display text-gm-ink text-3xl">{t("cheat.title")}</h1>
                <p className="text-gm-ink-soft mt-2 max-w-2xl">{t("cheat.intro")}</p>
                <div className="relative mt-6 max-w-md">
                    <Search className="text-gm-ink-dim pointer-events-none absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2" aria-hidden="true" />
                    <input
                        type="search"
                        value={query}
                        onChange={event => setQuery(event.target.value)}
                        placeholder={t("cheat.search")}
                        aria-label={t("cheat.search")}
                        className="gm-field w-full ps-9"
                    />
                </div>

                {groups.length === 0 ? <p className="text-gm-ink-soft mt-8">{t("cheat.empty")}</p> : null}

                {groups.map(({ group, docs }) => (
                    <section key={group.id} className="mt-10" aria-labelledby={`group-${group.id}`}>
                        <h2 id={`group-${group.id}`} className="font-display text-gm-cyan mb-4 text-xl">
                            {pick(group.title)}
                        </h2>
                        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                            {docs.map(doc => (
                                <article key={doc.name} id={`cmd-${doc.name}`} className="gm-panel min-w-0 scroll-mt-24 p-4">
                                    <div className="flex items-start gap-2">
                                        <h3 className="text-gm-lime me-auto text-lg font-bold">
                                            <span className="[font-family:var(--font-code)]">{doc.name}</span>
                                        </h3>
                                    </div>
                                    <p className="text-gm-ink-soft mt-1 text-sm">{pick(doc.summary)}</p>
                                    <div className="bg-gm-void border-gm-line mt-3 flex items-center gap-2 rounded-[0.75rem] border px-3 py-1.5">
                                        <code className="text-gm-ink min-w-0 flex-1 [font-family:var(--font-code)] text-xs [overflow-wrap:anywhere]">{doc.synopsis}</code>
                                        <CopyButton text={doc.synopsis} />
                                    </div>
                                    {doc.options.length > 0 ? (
                                        <dl className="mt-3 grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 text-sm">
                                            {doc.options.map(([flag, text]) => (
                                                <div key={flag} className="contents">
                                                    <dt className="text-gm-gold [font-family:var(--font-code)] text-xs leading-5">{flag}</dt>
                                                    <dd className="text-gm-ink-soft">{pick(text)}</dd>
                                                </div>
                                            ))}
                                        </dl>
                                    ) : null}
                                    {doc.examples.length > 0 ? (
                                        <ul className="mt-3 flex flex-col gap-1.5" role="list">
                                            {doc.examples.map(([command, text]) => (
                                                <li key={command} className="flex items-start gap-2">
                                                    <div className="min-w-0 flex-1">
                                                        <code className="text-gm-ink block w-fit max-w-full [font-family:var(--font-code)] text-xs [overflow-wrap:anywhere]">$ {command}</code>
                                                        <p className="text-gm-ink-dim mt-1 text-xs">{pick(text)}</p>
                                                    </div>
                                                    <CopyButton text={command} />
                                                </li>
                                            ))}
                                        </ul>
                                    ) : null}
                                </article>
                            ))}
                        </div>
                    </section>
                ))}
            </div>
        </PageLayout>
    );
}
