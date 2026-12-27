"use client";

import { withoutMarks } from "@mastery/i18n/bidi";
import { textDirection } from "@mastery/i18n/languages";
import { ArrowRight, Bug, Search, X } from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import { ERROR_ENTRIES, entriesByCategory } from "~/lib/errors/entries";
import { errorPath } from "~/lib/errors/links";
import { search } from "~/lib/errors/search";
import { errorIndex } from "~/lib/errors/searchDocs";
import { ERROR_CATEGORIES, type ErrorEntry } from "~/lib/errors/types";
import { FINDER_EXAMPLES } from "~/translations/errorFinder";

import { PageLayout } from "../layout/PageLayout";
import { RichText } from "../RichText";
import { Sheet } from "../sheet/Sheet";
import { useErrorText } from "./useErrorText";

/** One letter matches too much to mean anything. */
const isSearching = (query: string) => Array.from(query.trim()).length >= 2;

const readUrlQuery = () => new URLSearchParams(window.location.search).get("q") ?? "";

function KindBadge({ kind }: { kind: ErrorEntry["kind"] }) {
    const { text } = useErrorText();
    return (
        <span
            className={`rounded-full border px-2 py-0.5 text-[11px] font-bold ${
                kind === "error" ? "border-gm-coral/60 text-gm-coral" : "border-gm-gold-edge text-gm-gold"
            }`}>
            {kind === "error" ? text("finder.kind.errorShort") : text("finder.kind.silentShort")}
        </span>
    );
}

function EntryRow({ entry }: { entry: ErrorEntry }) {
    const { entry: textOf, pick } = useErrorText();
    const prose = textOf(entry.slug);
    return (
        <li className="border-gm-rule border-b last:border-b-0">
            <Link
                href={errorPath(entry.slug)}
                className="group hover:bg-gm-deep/50 focus-visible:outline-gm-cyan flex items-start gap-3 px-4 py-3.5 transition-colors duration-150 focus-visible:outline-3 focus-visible:-outline-offset-3 sm:px-5">
                <span className="min-w-0 flex-1">
                    <span className="text-gm-ink flex flex-wrap items-center gap-x-2.5 gap-y-1 font-semibold">
                        {pick(prose.title)}
                        <KindBadge kind={entry.kind} />
                    </span>
                    <span className="text-gm-ink-soft mt-1 block text-sm leading-relaxed text-pretty">
                        <RichText text={pick(prose.summary)} />
                    </span>
                    {entry.message && (
                        <code
                            dir="ltr"
                            className="text-gm-coral mt-1.5 block [font-family:var(--font-code)] text-xs [overflow-wrap:anywhere]">
                            {entry.message}
                        </code>
                    )}
                </span>
                <ArrowRight
                    className="text-gm-ink-dim group-hover:text-gm-cyan mt-1 h-4 w-4 shrink-0 transition-colors duration-150 rtl:rotate-180"
                    aria-hidden="true"
                />
            </Link>
        </li>
    );
}

/** /errors/: paste an error or describe a problem, get the entries that fit; or browse them all. */
export function ErrorFinder() {
    const { text, pick, language } = useErrorText();
    const [query, setQuery] = useState("");
    const inputRef = useRef<HTMLInputElement>(null);

    // `?q=` seeds the field once the page is on screen, and follows Back and Forward afterwards.
    useEffect(() => {
        const sync = () => setQuery(readUrlQuery());
        sync();
        window.addEventListener("popstate", sync);
        return () => window.removeEventListener("popstate", sync);
    }, []);

    const update = useCallback((value: string) => {
        setQuery(value);
        const url = new URL(window.location.href);
        if (value.trim()) url.searchParams.set("q", value);
        else url.searchParams.delete("q");
        window.history.replaceState(null, "", url);
    }, []);

    const searching = isSearching(query);
    const hits = useMemo(
        () =>
            searching
                ? search(errorIndex(language), query).flatMap(hit => ERROR_ENTRIES.find(e => e.slug === hit.id) ?? [])
                : [],
        [query, searching, language],
    );

    return (
        <PageLayout>
            <div className="container mx-auto px-4 pt-10 pb-24 sm:pt-14">
                <header className="max-w-[44rem]">
                    <p className="text-gm-cyan flex items-center gap-2 text-sm">
                        <Bug className="h-4 w-4" aria-hidden="true" />
                        <span className="[font-family:var(--font-code)]">{text("finder.tab")}</span>
                    </p>
                    <h1 className="font-display text-gm-ink mt-3 text-[clamp(2rem,5vw,3.5rem)] leading-[1.12] [text-wrap:balance] [overflow-wrap:anywhere] sm:[overflow-wrap:normal]">
                        {text("finder.title")}
                    </h1>
                    <p className="text-gm-ink-soft mt-5 text-lg leading-relaxed text-pretty">{text("finder.lead")}</p>
                </header>

                <form role="search" onSubmit={event => event.preventDefault()} className="mt-8 max-w-[44rem]">
                    <label htmlFor="error-search" className="sr-only">
                        {text("finder.search.label")}
                    </label>
                    <div className="border-gm-line bg-gm-night focus-within:border-gm-cyan flex items-center gap-3 rounded-[10px] border-2 px-4">
                        <Search className="text-gm-ink-dim h-5 w-5 shrink-0" aria-hidden="true" />
                        <input
                            ref={inputRef}
                            id="error-search"
                            type="search"
                            // Empty, it follows the page, so the placeholder does too
                            dir={query ? "auto" : textDirection(language)}
                            value={query}
                            onChange={event => update(event.target.value)}
                            placeholder={text("finder.search.placeholder")}
                            autoComplete="off"
                            autoCapitalize="off"
                            spellCheck={false}
                            className="text-gm-ink placeholder:text-gm-ink-dim min-h-14 min-w-0 flex-1 bg-transparent [font-family:var(--font-code)] text-base outline-none [&::-webkit-search-cancel-button]:hidden"
                        />
                        {query && (
                            <button
                                type="button"
                                onClick={() => {
                                    update("");
                                    inputRef.current?.focus();
                                }}
                                aria-label={text("finder.search.clear")}
                                className="text-gm-ink-dim hover:text-gm-ink focus-visible:outline-gm-cyan flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-full focus-visible:outline-3">
                                <X className="h-4 w-4" aria-hidden="true" />
                            </button>
                        )}
                    </div>
                    {!query && (
                        <p className="text-gm-ink-dim mt-3 flex flex-wrap items-center gap-2 text-sm">
                            {text("finder.search.try")}
                            {FINDER_EXAMPLES.map(example => (
                                <button
                                    key={example.en}
                                    type="button"
                                    onClick={() => update(withoutMarks(pick(example)))}
                                    className="border-gm-line bg-gm-night text-gm-ink-soft hover:border-gm-cyan hover:text-gm-ink focus-visible:outline-gm-cyan cursor-pointer rounded-full border px-3 py-1 [font-family:var(--font-code)] text-xs focus-visible:outline-3 focus-visible:outline-offset-2">
                                    {pick(example)}
                                </button>
                            ))}
                        </p>
                    )}
                </form>

                <div className="mt-10" aria-live="polite">
                    {searching ? (
                        hits.length > 0 ? (
                            <Sheet
                                tab={text("finder.tab")}
                                meta={[
                                    hits.length === 1
                                        ? text("finder.search.one")
                                        : text("finder.search.count", { count: hits.length }),
                                ]}
                                className="max-w-[56rem] overflow-hidden">
                                <ul>
                                    {hits.map(entry => (
                                        <EntryRow key={entry.slug} entry={entry} />
                                    ))}
                                </ul>
                            </Sheet>
                        ) : (
                            <p className="text-gm-ink-soft max-w-[44rem]">
                                {text("finder.search.none", { query: query.trim() })}
                            </p>
                        )
                    ) : null}
                </div>

                {/* The full list stays under the results, so a reader whose words found nothing can browse. */}
                <section className={searching ? "mt-14" : "mt-4"} aria-labelledby="error-browse">
                    <h2 id="error-browse" className="text-gm-ink flex items-baseline gap-3 text-xl font-bold">
                        {text("finder.browse")}
                        <span className="text-gm-ink-dim text-sm font-normal">
                            {text("finder.count", { count: ERROR_ENTRIES.length })}
                        </span>
                    </h2>
                    <div className="mt-5 grid max-w-[56rem] gap-6">
                        {entriesByCategory()
                            .sort((a, b) => ERROR_CATEGORIES.indexOf(a.category) - ERROR_CATEGORIES.indexOf(b.category))
                            .map(({ category, entries }) => (
                                <Sheet
                                    key={category}
                                    tab={text(`finder.cat.${category}` as const)}
                                    meta={[entries.length.toLocaleString(language)]}
                                    className="overflow-hidden">
                                    <ul>
                                        {entries.map(entry => (
                                            <EntryRow key={entry.slug} entry={entry} />
                                        ))}
                                    </ul>
                                </Sheet>
                            ))}
                    </div>
                </section>
            </div>
        </PageLayout>
    );
}
