"use client";

import { plainValue } from "@mastery/i18n/typing";
import { ChevronDown, ChevronUp, Search, X } from "lucide-react";
import { useEffect, useMemo, useRef, useState, type KeyboardEvent, type ReactNode } from "react";

import { useI18n } from "~/contexts/LanguageContext";
import type { PagerRequest } from "~/shell/types";

import { shortcutLetter } from "./shortcuts";

/** The pattern as `less` reads it: a regular expression, or plain text when it is not a valid one. */
function searchPattern(text: string): RegExp {
    try {
        return new RegExp(text, "g");
    } catch {
        return new RegExp(text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "g");
    }
}

function marked(line: string, pattern: RegExp | null): ReactNode {
    if (!pattern) return line;
    const parts: ReactNode[] = [];
    let last = 0;
    for (const match of line.matchAll(pattern)) {
        if (match[0] === "") continue;
        parts.push(line.slice(last, match.index));
        parts.push(
            <mark key={match.index} className="bg-gm-gold text-gm-void">
                {match[0]}
            </mark>,
        );
        last = match.index + match[0].length;
    }
    parts.push(line.slice(last));
    return parts;
}

/**
 * `less` and `man` in the terminal: the text takes over the screen until `q`. The keys are those of the
 * real program; the buttons do the same on a phone.
 */
export function Pager({ request, onClose }: { request: PagerRequest; onClose: () => void }) {
    const { t } = useI18n();
    const [top, setTop] = useState(0);
    const [atEnd, setAtEnd] = useState(false);
    const [query, setQuery] = useState("");
    const [pattern, setPattern] = useState<RegExp | null>(null);
    const [found, setFound] = useState<number | null>(null);
    const [missed, setMissed] = useState(false);
    const screen = useRef<HTMLDivElement>(null);
    const field = useRef<HTMLInputElement>(null);
    const lines = useMemo(() => request.text.replace(/\n$/, "").split("\n"), [request.text]);
    const rows = () => [...(screen.current?.querySelectorAll<HTMLElement>("[data-line]") ?? [])];

    function measure() {
        const view = screen.current;
        if (!view) return;
        const first = rows().findIndex(row => row.offsetTop + row.offsetHeight > view.scrollTop + 1);
        setTop(Math.max(0, first));
        setAtEnd(view.scrollTop + view.clientHeight >= view.scrollHeight - 2);
    }

    useEffect(() => {
        screen.current?.focus({ preventScroll: true });
        measure();
    }, []);

    function scrollTo(offset: number) {
        const view = screen.current;
        if (!view) return;
        view.scrollTop = offset;
        measure();
    }
    const scrollBy = (pixels: number) => scrollTo((screen.current?.scrollTop ?? 0) + pixels);
    const pageHeight = () => Math.max(24, (screen.current?.clientHeight ?? 0) - 24);

    /** The next line with a match, from the last one found (or the top of the screen), around the end. */
    function search(expression: RegExp, step: 1 | -1) {
        const start = found !== null ? found + step : top;
        for (let index = 0; index < lines.length; index += 1) {
            const at = (((start + step * index) % lines.length) + lines.length) % lines.length;
            if (lines[at]!.search(expression) < 0) continue;
            setFound(at);
            setMissed(false);
            scrollTo(rows()[at]?.offsetTop ?? 0);
            return;
        }
        setFound(null);
        setMissed(true);
    }

    function submitSearch() {
        if (query === "") return;
        const expression = searchPattern(query);
        setPattern(expression);
        search(expression, 1);
        screen.current?.focus({ preventScroll: true });
    }

    function onKeyDown(event: KeyboardEvent<HTMLDivElement>) {
        if (event.ctrlKey || event.metaKey || event.altKey) return;
        if (event.target === field.current) {
            if (event.key === "Enter") {
                event.preventDefault();
                submitSearch();
            } else if (event.key === "Escape") screen.current?.focus({ preventScroll: true });
            return;
        }
        const key = event.key;
        const letter = shortcutLetter(event);
        // A button keeps Enter and Space for itself.
        if ((key === "Enter" || key === " ") && event.target !== screen.current) return;
        if (letter === "q" || key === "Escape") onClose();
        else if (key === "/" || event.code === "Slash") {
            setFound(null);
            field.current?.focus();
            field.current?.select();
        } else if (key === " " || key === "PageDown" || letter === "f") scrollBy(pageHeight());
        else if (key === "PageUp" || letter === "b") scrollBy(-pageHeight());
        else if (key === "ArrowDown" || key === "Enter" || letter === "j") scrollBy(24);
        else if (key === "ArrowUp" || letter === "k") scrollBy(-24);
        else if (key === "End" || (letter === "g" && event.shiftKey)) scrollTo(screen.current?.scrollHeight ?? 0);
        else if (key === "Home" || letter === "g") scrollTo(0);
        else if (letter === "n" && pattern) search(pattern, event.shiftKey ? -1 : 1);
        else return;
        event.preventDefault();
    }

    const button =
        "border-gm-line text-gm-ink-soft hover:border-gm-cyan focus-visible:outline-gm-cyan flex min-h-10 min-w-10 cursor-pointer items-center justify-center gap-1 rounded-lg border-2 px-2 focus-visible:outline-3";
    const width = String(lines.length).length;

    return (
        <div className="flex min-h-0 flex-1 flex-col" aria-live="off" onKeyDown={onKeyDown}>
            <div
                ref={screen}
                tabIndex={0}
                role="document"
                aria-label={request.title}
                onScroll={measure}
                className="gm-scroll text-gm-ink-soft focus-visible:outline-gm-cyan relative min-h-0 flex-1 overflow-y-auto px-3 py-2 outline-none focus-visible:outline-2 focus-visible:-outline-offset-2">
                {lines.map((line, index) => (
                    <p key={index} data-line className="min-h-6 break-words whitespace-pre-wrap">
                        {request.numbers ? (
                            <span className="text-gm-ink-dim select-none">{`${String(index + 1).padStart(width)} `}</span>
                        ) : null}
                        {marked(line, pattern)}
                    </p>
                ))}
            </div>
            <div className="border-gm-line flex flex-col items-start gap-1.5 border-t-2 px-2 py-2 text-xs">
                <p className="bg-gm-ink text-gm-void max-w-full truncate px-1.5" role="status">
                    {missed
                        ? "Pattern not found"
                        : `${request.title} ${top + 1}/${lines.length}${atEnd ? " (END)" : ""}`}
                </p>
                <div className="flex w-full items-center gap-1.5">
                    <label className="flex min-w-0 flex-1 items-center gap-1">
                        <span aria-hidden="true">/</span>
                        <input
                            ref={field}
                            value={query}
                            onChange={event => {
                                setQuery(plainValue(event.target));
                                setFound(null);
                                setMissed(false);
                            }}
                            aria-label={t("pager.search")}
                            autoCapitalize="off"
                            autoComplete="off"
                            autoCorrect="off"
                            spellCheck={false}
                            enterKeyHint="search"
                            className="border-gm-line text-gm-ink focus:border-gm-cyan min-h-10 w-full max-w-48 min-w-0 rounded-lg border-2 bg-transparent px-2 outline-none [@media(pointer:coarse)]:text-[16px]"
                        />
                    </label>
                    <button
                        type="button"
                        className={button}
                        onClick={() => (found !== null && pattern ? search(pattern, 1) : submitSearch())}
                        aria-label={t("pager.next")}
                        title={t("pager.next")}>
                        <Search className="h-4 w-4" aria-hidden="true" />
                    </button>
                    <button
                        type="button"
                        className={button}
                        onClick={() => scrollBy(-pageHeight())}
                        aria-label={t("pager.up")}
                        title={t("pager.up")}>
                        <ChevronUp className="h-4 w-4" aria-hidden="true" />
                    </button>
                    <button
                        type="button"
                        className={button}
                        onClick={() => scrollBy(pageHeight())}
                        aria-label={t("pager.down")}
                        title={t("pager.down")}>
                        <ChevronDown className="h-4 w-4" aria-hidden="true" />
                    </button>
                    <button
                        type="button"
                        className={button}
                        onClick={onClose}
                        aria-label={t("pager.close")}
                        title={t("pager.close")}>
                        <X className="h-4 w-4" aria-hidden="true" />
                        <span aria-hidden="true">q</span>
                    </button>
                </div>
            </div>
        </div>
    );
}
