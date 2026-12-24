"use client";

import { BookOpen, ChevronsDownUp, ChevronsUpDown } from "lucide-react";
import { useCallback, useEffect, useMemo, useState } from "react";

import { useI18n } from "~/contexts/LanguageContext";
import { CHEAT_ENTRIES, cheatCategories, findCheatEntry } from "~/lib/cheatsheet/entries";
import { searchCheatSheet } from "~/lib/cheatsheet/search";
import type { CheatCategory } from "~/lib/cheatsheet/types";

import { PageLayout } from "../layout/PageLayout";
import { DatasetPicker, usePlaygroundDataset } from "../Playground";
import { Sheet } from "../sheet/Sheet";
import { CheatEntryView } from "./CheatEntryView";
import { CheatSearchField } from "./CheatSearchField";
import { useCheatText } from "./useCheatText";
import { ClauseOrder } from "./Visuals";

/** One letter matches too much to mean anything. */
const isSearching = (query: string) => Array.from(query.trim()).length >= 2;

const categoryAnchor = (category: CheatCategory) => `cat-${category}`;

/** Brings an element into view once React has drawn it, gently unless motion is reduced. */
function scrollToId(id: string) {
    requestAnimationFrame(() => {
        const element = document.getElementById(id);
        if (!element) return;
        const reduce = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
        element.scrollIntoView?.({ block: "start", behavior: reduce ? "auto" : "smooth" });
    });
}

/**
 * /cheatsheet/: every entry, grouped by topic, searchable. A link to `#<entry>` opens that entry.
 * The examples run on the dataset picked here, which is also the playground's.
 */
export function CheatSheetPage() {
    const { text } = useCheatText();
    const { language } = useI18n();
    const [dataset, setDataset] = usePlaygroundDataset();
    const [query, setQuery] = useState("");
    const [open, setOpen] = useState<ReadonlySet<string>>(() => new Set());
    const seed = dataset.schema + dataset.visible;

    const searching = isSearching(query);
    const hits = useMemo(
        () => (searching ? searchCheatSheet(CHEAT_ENTRIES, query, language) : []),
        [query, searching, language],
    );
    const groups = useMemo(() => cheatCategories(), []);

    const toggle = useCallback((id: string) => {
        setOpen(previous => {
            const next = new Set(previous);
            if (next.has(id)) next.delete(id);
            else next.add(id);
            return next;
        });
    }, []);

    /** Opens an entry, puts it in the address and scrolls to it. */
    const show = useCallback((id: string, push = true) => {
        if (!findCheatEntry(id)) return;
        setQuery("");
        setOpen(previous => new Set(previous).add(id));
        if (push && window.location.hash !== `#${id}`) window.history.pushState(null, "", `#${id}`);
        scrollToId(id);
    }, []);

    // `#<entry>` in the address opens that entry, on arrival and on Back and Forward.
    useEffect(() => {
        const follow = () => {
            const id = decodeURIComponent(window.location.hash.slice(1));
            if (findCheatEntry(id)) show(id, false);
        };
        follow();
        window.addEventListener("hashchange", follow);
        window.addEventListener("popstate", follow);
        return () => {
            window.removeEventListener("hashchange", follow);
            window.removeEventListener("popstate", follow);
        };
    }, [show]);

    const allOpen = open.size >= CHEAT_ENTRIES.length;
    const entryProps = (id: string) => ({
        open: open.has(id),
        onToggle: () => toggle(id),
        mode: "page" as const,
        datasetId: dataset.id,
        seed,
        onRelated: (other: string) => show(other),
    });

    return (
        <PageLayout>
            <div className="container mx-auto px-4 pt-10 pb-24 sm:pt-14">
                <header className="max-w-[46rem]">
                    <p className="text-gm-cyan flex items-center gap-2 text-sm">
                        <BookOpen className="h-4 w-4" aria-hidden="true" />
                        <span className="[font-family:var(--font-code)]">{text("cheat.tab")}</span>
                    </p>
                    <h1 className="font-display text-gm-ink mt-3 text-[clamp(2rem,5vw,3.5rem)] leading-[1.12] [text-wrap:balance] [overflow-wrap:anywhere] sm:[overflow-wrap:normal]">
                        {text("cheat.title")}
                    </h1>
                    <p className="text-gm-ink-soft mt-5 text-lg leading-relaxed text-pretty">{text("cheat.lead")}</p>
                </header>

                <div className="mt-8 flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
                    <div className="w-full max-w-[46rem]">
                        <CheatSearchField value={query} onChange={setQuery} />
                    </div>
                    <DatasetPicker value={dataset.id} onChange={setDataset} />
                </div>

                <div className="mt-10 grid gap-8 lg:grid-cols-[13rem_minmax(0,1fr)] lg:gap-10">
                    <CategoryNav groups={groups} />

                    <div className="min-w-0" aria-live="polite">
                        {searching ? (
                            hits.length > 0 ? (
                                <Sheet
                                    tab={text("cheat.tab")}
                                    meta={[
                                        hits.length === 1
                                            ? text("cheat.search.one")
                                            : text("cheat.search.count", { count: hits.length }),
                                    ]}
                                    className="overflow-hidden">
                                    {hits.map(entry => (
                                        <CheatEntryView key={entry.id} entry={entry} {...entryProps(entry.id)} />
                                    ))}
                                </Sheet>
                            ) : (
                                <p className="text-gm-ink-soft">{text("cheat.search.none", { query: query.trim() })}</p>
                            )
                        ) : (
                            <>
                                <section aria-labelledby="cheat-overview" className="mb-10">
                                    <h2 id="cheat-overview" className="text-gm-ink text-xl font-bold">
                                        {text("cheat.overview")}
                                    </h2>
                                    <p className="text-gm-ink-soft mt-1.5 mb-4 max-w-[62ch] text-sm leading-relaxed">
                                        {text("cheat.overview.lead")}
                                    </p>
                                    <ClauseOrder className="max-w-[40rem]" />
                                </section>

                                <div className="mb-4 flex flex-wrap items-baseline justify-between gap-3">
                                    <p className="text-gm-ink-dim text-sm">
                                        {text("cheat.count", { count: CHEAT_ENTRIES.length })}
                                    </p>
                                    <button
                                        type="button"
                                        onClick={() =>
                                            setOpen(allOpen ? new Set() : new Set(CHEAT_ENTRIES.map(entry => entry.id)))
                                        }
                                        className="text-gm-ink-soft hover:text-gm-cyan focus-visible:outline-gm-cyan inline-flex min-h-9 cursor-pointer items-center gap-1.5 rounded-[6px] px-2 text-sm font-semibold focus-visible:outline-3">
                                        {allOpen ? (
                                            <ChevronsDownUp className="h-4 w-4" aria-hidden="true" />
                                        ) : (
                                            <ChevronsUpDown className="h-4 w-4" aria-hidden="true" />
                                        )}
                                        {allOpen ? text("cheat.collapseAll") : text("cheat.expandAll")}
                                    </button>
                                </div>

                                <div className="flex flex-col gap-10">
                                    {groups.map(({ category, entries }) => (
                                        <section
                                            key={category}
                                            id={categoryAnchor(category)}
                                            aria-labelledby={`${categoryAnchor(category)}-title`}
                                            className="scroll-mt-6">
                                            <h2
                                                id={`${categoryAnchor(category)}-title`}
                                                className="text-gm-ink mb-3 flex items-baseline gap-3 text-xl font-bold">
                                                {text(`cheat.cat.${category}`)}
                                                <span className="text-gm-ink-dim text-sm font-normal">
                                                    {entries.length.toLocaleString(language)}
                                                </span>
                                            </h2>
                                            <Sheet
                                                tab={text(`cheat.cat.${category}`)}
                                                meta={[text("cheat.count", { count: entries.length })]}
                                                className="overflow-hidden">
                                                {entries.map(entry => (
                                                    <CheatEntryView
                                                        key={entry.id}
                                                        entry={entry}
                                                        {...entryProps(entry.id)}
                                                    />
                                                ))}
                                            </Sheet>
                                        </section>
                                    ))}
                                </div>
                            </>
                        )}
                    </div>
                </div>
            </div>
        </PageLayout>
    );
}

/** The topics: a sticky list beside the entries on wide screens, a row of chips above them on small ones. */
function CategoryNav({ groups }: { groups: ReturnType<typeof cheatCategories> }) {
    const { text, language } = useCheatText();
    return (
        <nav aria-label={text("cheat.categories")} className="min-w-0">
            <p className="text-gm-ink-dim mb-2 hidden text-xs font-semibold lg:block">{text("cheat.categories")}</p>
            <ul className="gm-scroll -mx-4 flex gap-1.5 overflow-x-auto px-4 pb-1 lg:sticky lg:top-6 lg:mx-0 lg:flex-col lg:gap-0.5 lg:overflow-visible lg:px-0">
                {groups.map(({ category, entries }) => (
                    <li key={category} className="shrink-0">
                        <a
                            href={`#${categoryAnchor(category)}`}
                            className="border-gm-line text-gm-ink-soft hover:border-gm-cyan hover:text-gm-ink focus-visible:outline-gm-cyan lg:hover:bg-gm-deep/60 flex min-h-9 items-center justify-between gap-3 rounded-full border px-3 text-sm font-semibold whitespace-nowrap focus-visible:outline-3 focus-visible:outline-offset-2 lg:rounded-[6px] lg:border-0 lg:px-2 lg:whitespace-normal">
                            {text(`cheat.cat.${category}`)}
                            <span className="text-gm-ink-dim text-xs font-normal tabular-nums">
                                {entries.length.toLocaleString(language)}
                            </span>
                        </a>
                    </li>
                ))}
            </ul>
        </nav>
    );
}
