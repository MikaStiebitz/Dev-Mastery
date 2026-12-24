"use client";

import { textIn } from "@mastery/i18n/text";
import { Check, Copy, ExternalLink, Search, ShieldAlert, Star } from "lucide-react";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";

import { coursePath } from "~/content";
import {
    DIRECTORY,
    DIRECTORY_CHECKED,
    DIRECTORY_KINDS,
    DIRECTORY_TOPICS,
    POPULARITY_SOURCES,
    type DirectoryEntry,
    type DirectoryKind,
} from "~/content/directory";
import { useI18n } from "~/contexts/LanguageContext";
import { ACCOUNT_API_URL } from "~/env";
import {
    EMPTY_FILTER,
    filterDirectory,
    filterFromSearch,
    hostOf,
    kindCounts,
    searchFromFilter,
    type DirectoryFilter,
} from "~/lib/directory";
import { fetchDirectoryStatus, type LinkStatus } from "~/lib/directoryStatus";

import { PageLayout } from "../layout/PageLayout";
import { RichText } from "../RichText";

const KIND_TONE: Record<DirectoryKind, string> = {
    agent: "border-gm-cyan-edge text-gm-cyan",
    mcp: "border-gm-grape-hi text-gm-grape-hi",
    skill: "border-gm-lime-edge text-gm-lime",
    plugin: "border-gm-gold-edge text-gm-gold",
    hub: "border-gm-line text-gm-ink-soft",
};

function CopyLine({ text }: { text: string }) {
    const { t } = useI18n();
    const [copied, setCopied] = useState(false);
    return (
        <div className="bg-gm-void border-gm-line flex items-center gap-2 rounded-[0.75rem] border px-3 py-1.5">
            <code className="text-gm-ink min-w-0 flex-1 overflow-x-auto [font-family:var(--font-code)] text-xs whitespace-nowrap">
                {text}
            </code>
            <button
                type="button"
                onClick={() => {
                    // If the browser refuses the clipboard, the line stays visible to select by hand.
                    void navigator.clipboard
                        ?.writeText(text)
                        .then(() => {
                            setCopied(true);
                            window.setTimeout(() => setCopied(false), 1500);
                        })
                        .catch(() => undefined);
                }}
                className="text-gm-ink-dim hover:text-gm-ink focus-visible:outline-gm-cyan inline-flex min-h-8 shrink-0 cursor-pointer items-center gap-1 rounded-lg px-2 text-xs font-semibold focus-visible:outline-3 focus-visible:outline-offset-2"
                aria-label={`${t("directory.copy")}: ${text}`}>
                {copied ? (
                    <Check className="h-3.5 w-3.5" aria-hidden="true" />
                ) : (
                    <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                )}
                {copied ? t("directory.copied") : t("directory.copy")}
            </button>
        </div>
    );
}

/** One line from the daily link check; nothing until it has seen this entry. */
function CheckedLine({ status }: { status: LinkStatus }) {
    const { t, language } = useI18n();
    const date = new Date(status.checkedAt).toLocaleDateString(language, { day: "numeric", month: "long" });
    return (
        <p className={`text-xs ${status.ok ? "text-gm-ink-dim" : "text-gm-coral font-semibold"}`}>
            {t(status.ok ? "directory.linkOk" : "directory.linkGone", { date })}
            {status.ok && status.version ? ` · ${t("directory.version", { version: status.version })}` : ""}
        </p>
    );
}

function EntryCard({ entry, status }: { entry: DirectoryEntry; status: LinkStatus | undefined }) {
    const { t, pick } = useI18n();
    return (
        <article id={`entry-${entry.id}`} className="gm-panel flex h-full scroll-mt-24 flex-col gap-3 p-4 sm:p-5">
            <div className="flex flex-wrap items-center gap-1.5 text-[0.7rem] font-bold tracking-wide uppercase">
                <span className={`rounded-full border-2 px-2 py-0.5 ${KIND_TONE[entry.kind]}`}>
                    {t(`directory.kind.${entry.kind}.one`)}
                </span>
                {entry.top ? (
                    <span className="border-gm-gold-edge bg-gm-gold text-gm-void inline-flex items-center gap-1 rounded-full border-2 px-2 py-0.5">
                        <Star className="h-3 w-3 fill-current" aria-hidden="true" />
                        {t("directory.top")}
                    </span>
                ) : null}
                <span className="border-gm-line text-gm-ink-dim rounded-full border-2 px-2 py-0.5">
                    {entry.origin === "vendor" ? t("directory.vendor") : t("directory.community")}
                </span>
                {entry.openSource ? (
                    <span className="border-gm-line text-gm-ink-dim rounded-full border-2 px-2 py-0.5">
                        {t("directory.openSource")}
                    </span>
                ) : null}
            </div>
            <div>
                <h3 className="text-gm-ink text-lg leading-tight font-bold">{entry.name}</h3>
                <p className="text-gm-ink-dim text-xs">{entry.publisher}</p>
            </div>
            <p className="text-gm-ink-soft text-sm leading-relaxed">
                <RichText text={pick(entry.what)} />
            </p>
            <p className="text-sm leading-relaxed">
                <span className="text-gm-cyan font-semibold">{t("directory.useFor")} </span>
                <span className="text-gm-ink">
                    <RichText text={pick(entry.useFor)} />
                </span>
            </p>
            {entry.install ? (
                <div className="grid min-w-0 grid-cols-[minmax(0,1fr)] gap-1">
                    <span className="text-gm-ink-dim text-xs">{t("directory.installNote")}</span>
                    <CopyLine text={entry.install} />
                </div>
            ) : null}
            <div className="mt-auto grid justify-items-start gap-1">
                {status ? <CheckedLine status={status} /> : null}
                <a
                    href={entry.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-gm-cyan hover:text-gm-ink focus-visible:outline-gm-cyan inline-flex items-center gap-1.5 rounded text-sm font-semibold underline-offset-4 hover:underline focus-visible:outline-3 focus-visible:outline-offset-2">
                    {t("directory.source")}
                    <span className="text-gm-ink-dim [font-family:var(--font-code)] text-xs font-normal">
                        {hostOf(entry.url)}
                    </span>
                    <ExternalLink className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    <span className="sr-only">{t("directory.external")}</span>
                </a>
            </div>
        </article>
    );
}

export function Chip({
    pressed,
    onClick,
    children,
}: {
    pressed: boolean;
    onClick: () => void;
    children: React.ReactNode;
}) {
    return (
        <button
            type="button"
            aria-pressed={pressed}
            onClick={onClick}
            className={`focus-visible:outline-gm-cyan inline-flex min-h-9 cursor-pointer items-center gap-1.5 rounded-full border-2 px-3 text-sm font-semibold transition-colors duration-150 focus-visible:outline-3 focus-visible:outline-offset-2 ${
                pressed
                    ? "border-gm-cyan bg-gm-cyan text-gm-void"
                    : "border-gm-line bg-gm-night text-gm-ink-soft hover:border-gm-grape-hi hover:text-gm-ink"
            }`}>
            {children}
        </button>
    );
}

/** The directory: every entry filterable by type, topic and text, with the filter kept in the URL. */
export function DirectoryPage() {
    const { t, language } = useI18n();
    const [filter, setFilter] = useState<DirectoryFilter>(EMPTY_FILTER);
    const [statuses, setStatuses] = useState<Record<string, LinkStatus>>({});
    useEffect(() => {
        let live = true;
        void fetchDirectoryStatus(ACCOUNT_API_URL).then(result => {
            if (live) setStatuses(result);
        });
        return () => {
            live = false;
        };
    }, []);

    // The URL is read once after hydration (the page is static), then kept in step with the filter.
    useEffect(() => {
        setFilter(filterFromSearch(window.location.search));
    }, []);
    useEffect(() => {
        const next = `${window.location.pathname}${searchFromFilter(filter)}${window.location.hash}`;
        if (next !== `${window.location.pathname}${window.location.search}${window.location.hash}`) {
            window.history.replaceState(window.history.state, "", next);
        }
    }, [filter]);

    const shown = useMemo(() => filterDirectory(filter, language), [filter, language]);
    const counts = useMemo(() => kindCounts(filter, language), [filter, language]);
    const update = (patch: Partial<DirectoryFilter>) => setFilter(current => ({ ...current, ...patch }));
    const checked = new Date(`${DIRECTORY_CHECKED}T12:00:00Z`).toLocaleDateString(language, {
        day: "numeric",
        month: "long",
        year: "numeric",
        timeZone: "UTC",
    });
    const filtered = filter.kind !== null || filter.topic !== null || filter.query !== "" || filter.topOnly;

    return (
        <PageLayout>
            <div className="container mx-auto grid max-w-6xl grid-cols-[minmax(0,1fr)] gap-8 px-4 py-8 sm:py-12">
                <header className="grid gap-3">
                    <p className="text-gm-cyan text-sm font-bold tracking-widest uppercase">{t("directory.kicker")}</p>
                    <h1 className="font-display text-gm-ink text-[clamp(2rem,5vw,3.25rem)] leading-[1.05] [text-wrap:balance]">
                        {t("directory.title")}
                    </h1>
                    <p className="text-gm-ink-soft max-w-3xl text-lg leading-relaxed">
                        {t("directory.lead", { count: DIRECTORY.length })}
                    </p>
                    <p className="text-gm-ink-dim text-sm">{t("directory.checked", { date: checked })}</p>
                </header>

                <aside className="border-gm-coral-edge bg-gm-night flex gap-3 rounded-[1.1rem] border-2 p-4 sm:p-5">
                    <ShieldAlert className="text-gm-coral mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
                    <div className="grid gap-1">
                        <p className="text-gm-ink font-bold">{t("directory.caution.title")}</p>
                        <p className="text-gm-ink-soft text-sm leading-relaxed">
                            {t("directory.caution.text")}{" "}
                            <Link
                                href={coursePath("toolbox")}
                                className="text-gm-cyan hover:text-gm-ink font-semibold underline underline-offset-4">
                                {t("directory.caution.link")}
                            </Link>
                        </p>
                    </div>
                </aside>

                <section aria-label={t("directory.filters")} className="grid gap-4">
                    <div className="flex flex-wrap items-center gap-3">
                        <div className="relative w-full max-w-md">
                            <Search
                                className="text-gm-ink-dim pointer-events-none absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2"
                                aria-hidden="true"
                            />
                            <input
                                type="search"
                                value={filter.query}
                                // Empty, it follows the page, so the placeholder does too
                                dir={filter.query ? "auto" : undefined}
                                onChange={event => update({ query: event.target.value })}
                                placeholder={t("directory.search")}
                                aria-label={t("directory.search")}
                                className="gm-field w-full ps-9"
                            />
                        </div>
                        <label className="text-gm-ink-soft inline-flex min-h-9 cursor-pointer items-center gap-2 text-sm font-semibold">
                            <input
                                type="checkbox"
                                checked={filter.topOnly}
                                onChange={event => update({ topOnly: event.target.checked })}
                                className="accent-gm-gold h-4 w-4"
                            />
                            {t("directory.topOnly")}
                        </label>
                    </div>
                    <div role="group" aria-label={t("directory.kindLabel")} className="flex flex-wrap gap-2">
                        <Chip pressed={filter.kind === null} onClick={() => update({ kind: null })}>
                            {t("directory.kind.all")}
                            <span className="tabular-nums opacity-75">{counts.all.toLocaleString(language)}</span>
                        </Chip>
                        {DIRECTORY_KINDS.map(kind => (
                            <Chip key={kind} pressed={filter.kind === kind} onClick={() => update({ kind })}>
                                {t(`directory.kind.${kind}`)}
                                <span className="tabular-nums opacity-75">{counts[kind].toLocaleString(language)}</span>
                            </Chip>
                        ))}
                    </div>
                    <div role="group" aria-label={t("directory.topicLabel")} className="flex flex-wrap gap-1.5">
                        <Chip pressed={filter.topic === null} onClick={() => update({ topic: null })}>
                            {t("directory.topic.all")}
                        </Chip>
                        {DIRECTORY_TOPICS.map(topic => (
                            <Chip
                                key={topic}
                                pressed={filter.topic === topic}
                                onClick={() => update({ topic: filter.topic === topic ? null : topic })}>
                                {t(`directory.topic.${topic}`)}
                            </Chip>
                        ))}
                    </div>
                    {filter.kind ? (
                        <p className="text-gm-ink-soft max-w-3xl text-sm leading-relaxed">
                            {t(`directory.kind.${filter.kind}.hint`)}
                        </p>
                    ) : null}
                </section>

                <section aria-live="polite" aria-label={t("directory.results", { count: shown.length })}>
                    <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                        <p className="text-gm-ink-dim text-sm font-semibold">
                            {t("directory.results", { count: shown.length })}
                        </p>
                        {filtered ? (
                            <button
                                type="button"
                                onClick={() => setFilter(EMPTY_FILTER)}
                                className="text-gm-cyan hover:text-gm-ink focus-visible:outline-gm-cyan cursor-pointer rounded text-sm font-semibold underline underline-offset-4 focus-visible:outline-3">
                                {t("directory.reset")}
                            </button>
                        ) : null}
                    </div>
                    {shown.length === 0 ? (
                        <p className="text-gm-ink-soft">{t("directory.empty")}</p>
                    ) : (
                        <ul className="grid grid-cols-[minmax(0,1fr)] gap-4 sm:grid-cols-2 lg:grid-cols-3">
                            {shown.map(entry => (
                                <li key={entry.id}>
                                    <EntryCard entry={entry} status={statuses[entry.id]} />
                                </li>
                            ))}
                        </ul>
                    )}
                </section>

                <footer className="border-gm-line text-gm-ink-dim grid gap-2 border-t-2 pt-6 text-sm leading-relaxed">
                    <p className="text-gm-ink font-semibold">{t("directory.sources.title")}</p>
                    <p className="max-w-3xl">{t("directory.sources.text")}</p>
                    <ul className="flex flex-wrap gap-x-5 gap-y-1">
                        {POPULARITY_SOURCES.map(source => (
                            <li key={source.href}>
                                <a
                                    href={source.href}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="text-gm-cyan hover:text-gm-ink underline underline-offset-4">
                                    {textIn(source.label, language)}
                                </a>
                            </li>
                        ))}
                    </ul>
                </footer>
            </div>
        </PageLayout>
    );
}
