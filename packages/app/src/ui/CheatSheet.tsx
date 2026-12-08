"use client";

import { Check, Copy, Search } from "lucide-react";
import { useMemo, useState } from "react";

import { entryName, searchCheatSheet, type CheatGroup } from "../cheatsheet";
import { localize } from "../registry";
import { createAppTranslator, type AppStringKey } from "../strings";

function CopyButton({ text, label, copiedLabel }: { text: string; label: string; copiedLabel: string }) {
    const [copied, setCopied] = useState(false);
    return (
        <button
            type="button"
            onClick={() => {
                void navigator.clipboard?.writeText(text).then(() => {
                    setCopied(true);
                    window.setTimeout(() => setCopied(false), 1500);
                });
            }}
            className="text-gm-ink-dim hover:text-gm-ink focus-visible:outline-gm-cyan inline-flex min-h-8 shrink-0 cursor-pointer items-center gap-1 rounded-lg px-2 text-xs font-semibold focus-visible:outline-3 focus-visible:outline-offset-2"
            aria-label={`${label}: ${text}`}>
            {copied ? <Check className="h-3.5 w-3.5" aria-hidden="true" /> : <Copy className="h-3.5 w-3.5" aria-hidden="true" />}
            {copied ? copiedLabel : label}
        </button>
    );
}

export interface CheatSheetProps {
    groups: readonly CheatGroup[];
    language: string;
    title: string;
    intro: string;
    messages?: Partial<Record<AppStringKey, string>>;
}

/**
 * The page body of an app's cheat sheet (wrap it in the app's page layout): a search field and the
 * groups as cards, each with its syntax, its parts and copyable examples. The data is the app's
 * `CheatGroup[]`.
 */
export function CheatSheet({ groups, language, title, intro, messages }: CheatSheetProps) {
    const t = createAppTranslator(language, messages);
    const [query, setQuery] = useState("");
    const shown = useMemo(() => searchCheatSheet(groups, query), [groups, query]);

    return (
        <div className="container mx-auto max-w-5xl px-4 py-8">
            <h1 className="font-display text-gm-ink text-3xl">{title}</h1>
            <p className="text-gm-ink-soft mt-2 max-w-2xl">{intro}</p>
            <div className="relative mt-6 max-w-md">
                <Search
                    className="text-gm-ink-dim pointer-events-none absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2"
                    aria-hidden="true"
                />
                <input
                    type="search"
                    value={query}
                    onChange={event => setQuery(event.target.value)}
                    placeholder={t("cheat.search")}
                    aria-label={t("cheat.search")}
                    className="gm-field w-full ps-9"
                />
            </div>

            {shown.length === 0 ? <p className="text-gm-ink-soft mt-8">{t("cheat.empty")}</p> : null}

            {shown.map(group => (
                <section key={group.id} className="mt-10" aria-labelledby={`group-${group.id}`}>
                    <h2 id={`group-${group.id}`} className="font-display text-gm-cyan mb-4 text-xl">
                        {localize(group.title, language)}
                    </h2>
                    <div className="grid gap-4 md:grid-cols-2">
                        {group.entries.map(entry => (
                            <article key={entry.id} id={`entry-${entry.id}`} className="gm-panel scroll-mt-24 p-4">
                                <h3 className="text-gm-lime [font-family:var(--font-code)] text-lg font-bold [overflow-wrap:anywhere]">
                                    {entryName(entry.name, language)}
                                </h3>
                                <p className="text-gm-ink-soft mt-1 text-sm">{localize(entry.summary, language)}</p>
                                {entry.syntax ? (
                                    <div className="bg-gm-void border-gm-line mt-3 flex items-center gap-2 rounded-[0.75rem] border px-3 py-1.5">
                                        <code className="text-gm-ink min-w-0 flex-1 overflow-x-auto [font-family:var(--font-code)] text-xs whitespace-nowrap">
                                            {entry.syntax}
                                        </code>
                                        <CopyButton text={entry.syntax} label={t("cheat.copy")} copiedLabel={t("cheat.copied")} />
                                    </div>
                                ) : null}
                                {entry.parts && entry.parts.length > 0 ? (
                                    <dl className="mt-3 grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 text-sm">
                                        {entry.parts.map(([label, meaning]) => (
                                            <div key={label} className="contents">
                                                <dt className="text-gm-gold [font-family:var(--font-code)] text-xs leading-5">{label}</dt>
                                                <dd className="text-gm-ink-soft">{localize(meaning, language)}</dd>
                                            </div>
                                        ))}
                                    </dl>
                                ) : null}
                                <ul className="mt-3 flex flex-col gap-2" role="list">
                                    {entry.examples.map(([code, description]) => (
                                        <li key={code} className="flex items-start gap-2">
                                            <div className="min-w-0 flex-1">
                                                <code className="text-gm-ink block overflow-x-auto [font-family:var(--font-code)] text-xs whitespace-pre">
                                                    {code}
                                                </code>
                                                <span className="text-gm-ink-dim text-xs">{localize(description, language)}</span>
                                            </div>
                                            <CopyButton text={code} label={t("cheat.copy")} copiedLabel={t("cheat.copied")} />
                                        </li>
                                    ))}
                                </ul>
                            </article>
                        ))}
                    </div>
                </section>
            ))}
        </div>
    );
}
