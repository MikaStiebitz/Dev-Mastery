"use client";

import { ArrowUpRight } from "lucide-react";
import Link from "next/link";
import { useCallback, useMemo, useRef, useState } from "react";

import { useI18n } from "~/contexts/LanguageContext";
import { CHEAT_ENTRIES, CHEATSHEET_PATH, cheatCategories } from "~/lib/cheatsheet/entries";
import { searchCheatSheet } from "~/lib/cheatsheet/search";
import type { CheatCategory } from "~/lib/cheatsheet/types";

import { CheatEntryView } from "./CheatEntryView";
import { CheatSearchField } from "./CheatSearchField";
import { useCheatText } from "./useCheatText";

interface PlaygroundCheatSheetProps {
    datasetId: string;
    seed: string;
    /** Puts the SQL into the playground's editor, and runs it there if asked. */
    onUse: (sql: string, run: boolean) => void;
}

/**
 * The cheat sheet next to the playground's editor: search, a topic filter, and entries whose example
 * goes straight into the editor. The full page with runnable, editable examples is one link away.
 */
export function PlaygroundCheatSheet({ datasetId, seed, onUse }: PlaygroundCheatSheetProps) {
    const { text } = useCheatText();
    const { language } = useI18n();
    const [query, setQuery] = useState("");
    const [category, setCategory] = useState<CheatCategory | "all">("all");
    const [open, setOpen] = useState<string | null>(null);
    const listRef = useRef<HTMLDivElement>(null);

    const searching = Array.from(query.trim()).length >= 2;
    const entries = useMemo(() => {
        if (searching) return searchCheatSheet(CHEAT_ENTRIES, query, language);
        return category === "all" ? CHEAT_ENTRIES : CHEAT_ENTRIES.filter(entry => entry.category === category);
    }, [searching, query, language, category]);
    const categories = useMemo(() => cheatCategories().map(group => group.category), []);

    const openEntry = useCallback((id: string) => {
        setQuery("");
        setCategory("all");
        setOpen(id);
        requestAnimationFrame(() => {
            listRef.current?.querySelector(`[data-entry="${id}"]`)?.scrollIntoView?.({ block: "start" });
        });
    }, []);

    return (
        <div className="flex min-h-0 flex-1 flex-col">
            <div className="border-gm-rule flex flex-col gap-2 border-b p-3">
                <CheatSearchField value={query} onChange={setQuery} size="small" />
                {!searching && (
                    <div
                        role="group"
                        aria-label={text("cheat.categories")}
                        className="gm-scroll -mx-3 flex gap-1.5 overflow-x-auto px-3 pb-1">
                        {(["all", ...categories] as const).map(option => (
                            <button
                                key={option}
                                type="button"
                                onClick={() => setCategory(option)}
                                aria-pressed={category === option}
                                className="border-gm-line text-gm-ink-soft hover:border-gm-cyan hover:text-gm-ink aria-pressed:border-gm-cyan aria-pressed:bg-gm-deep aria-pressed:text-gm-ink focus-visible:outline-gm-cyan min-h-8 shrink-0 cursor-pointer rounded-full border px-2.5 text-xs font-semibold whitespace-nowrap focus-visible:outline-3 focus-visible:-outline-offset-3">
                                {option === "all" ? text("cheat.all") : text(`cheat.cat.${option}`)}
                            </button>
                        ))}
                    </div>
                )}
            </div>
            <div ref={listRef} className="gm-scroll min-h-[320px] flex-1 overflow-y-auto" aria-live="polite">
                {entries.length === 0 ? (
                    <p className="text-gm-ink-soft p-4 text-sm">{text("cheat.search.none", { query: query.trim() })}</p>
                ) : (
                    entries.map(entry => (
                        <div key={entry.id} data-entry={entry.id} className="scroll-mt-1">
                            <CheatEntryView
                                entry={entry}
                                open={open === entry.id}
                                onToggle={() => setOpen(previous => (previous === entry.id ? null : entry.id))}
                                mode="panel"
                                datasetId={datasetId}
                                seed={seed}
                                onUse={onUse}
                                onRelated={openEntry}
                            />
                        </div>
                    ))
                )}
            </div>
            <div className="border-gm-rule flex items-center justify-between gap-2 border-t px-3 py-2">
                <span className="text-gm-ink-dim text-xs">{text("cheat.count", { count: CHEAT_ENTRIES.length })}</span>
                <Link
                    href={CHEATSHEET_PATH}
                    className="text-gm-ink-soft hover:text-gm-cyan focus-visible:outline-gm-cyan inline-flex min-h-8 items-center gap-1 rounded-[6px] text-xs font-semibold focus-visible:outline-3">
                    {text("cheat.title")}
                    <ArrowUpRight className="h-3.5 w-3.5 rtl:-scale-x-100" aria-hidden="true" />
                </Link>
            </div>
        </div>
    );
}
