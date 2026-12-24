"use client";

import { hasRightToLeft } from "@mastery/i18n/bidi";
import { Check, Copy, Search } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";

import { entryName, plainLine, searchCheatSheet, showLine, type CheatGroup, type CheatLine } from "../cheatsheet";
import { localize } from "../registry";
import { createAppTranslator, type AppStringKey } from "../strings";
import { InlineText } from "./InlineText";
import { Names } from "./Names";

/**
 * Puts text on the clipboard. The async clipboard needs a secure page and the permission; where it is
 * missing or refuses (http on a school network, an embedded frame) the old selection copy still works.
 */
async function copyText(text: string): Promise<boolean> {
    try {
        if (navigator.clipboard?.writeText) {
            await navigator.clipboard.writeText(text);
            return true;
        }
    } catch {
        // Refused: try the selection copy below.
    }
    try {
        const area = document.createElement("textarea");
        area.value = text;
        area.setAttribute("readonly", "");
        area.style.position = "fixed";
        area.style.opacity = "0";
        document.body.appendChild(area);
        const previous = document.activeElement;
        area.select();
        const copied = document.execCommand("copy");
        area.remove();
        if (previous instanceof HTMLElement) previous.focus({ preventScroll: true });
        return copied;
    } catch {
        return false;
    }
}

function CopyButton({ text, label, copiedLabel }: { text: string; label: string; copiedLabel: string }) {
    const [copied, setCopied] = useState(false);
    const timer = useRef<number | undefined>(undefined);
    useEffect(() => () => window.clearTimeout(timer.current), []);
    return (
        <>
            {/* The pseudo-element makes the small button a 40px target without growing the row. */}
            <button
                type="button"
                onClick={() => {
                    void copyText(text).then(done => {
                        if (!done) return;
                        setCopied(true);
                        window.clearTimeout(timer.current);
                        timer.current = window.setTimeout(() => setCopied(false), 1500);
                    });
                }}
                className="text-gm-ink-dim hover:text-gm-ink focus-visible:outline-gm-cyan relative inline-flex min-h-8 shrink-0 cursor-pointer items-center gap-1 rounded-lg px-2 text-xs font-semibold after:absolute after:inset-x-0 after:-inset-y-1 focus-visible:outline-3 focus-visible:outline-offset-2"
                aria-label={`${label}: ${text}`}>
                {copied ? (
                    <Check className="text-gm-lime h-3.5 w-3.5" aria-hidden="true" />
                ) : (
                    <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                )}
                {copied ? copiedLabel : label}
            </button>
            <span role="status" className="sr-only">
                {copied ? copiedLabel : ""}
            </span>
        </>
    );
}

interface LineProps {
    line: CheatLine;
    language: string;
}

function CodeLine({ line, language, className }: LineProps & { className: string }) {
    const { text, dir } = showLine(line, language);
    return (
        <code dir={dir} className={`text-gm-ink overflow-x-auto [font-family:var(--font-code)] text-xs ${className}`}>
            {text}
        </code>
    );
}

/** The code type has no Persian or Hindi letters: a name made of words stands in the text type and runs like one. */
function EntryName({ name, language }: { name: CheatLine; language: string }) {
    const text = entryName(name, language);
    const words = /[\p{Script=Arabic}\p{Script=Devanagari}]/u.test(text);
    return (
        <h3
            dir={hasRightToLeft(text) ? "rtl" : undefined}
            className={`text-gm-lime text-lg font-bold [overflow-wrap:anywhere] rtl:text-right ${words ? "font-sans" : "[font-family:var(--font-code)]"}`}>
            {text}
        </h3>
    );
}

function PartLabel({ line, language }: LineProps) {
    const { text, dir } = showLine(line, language);
    return <bdi dir={dir}>{text}</bdi>;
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
    const shown = useMemo(() => searchCheatSheet(groups, query, language), [groups, query, language]);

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

            {/* Always there, so a screen reader hears it the moment a search runs dry. */}
            <p role="status" className={shown.length === 0 ? "text-gm-ink-soft mt-8" : "sr-only"}>
                {shown.length === 0 ? t("cheat.empty") : ""}
            </p>

            {shown.map(group => (
                <section key={group.id} className="mt-10" aria-labelledby={`group-${group.id}`}>
                    <h2 id={`group-${group.id}`} className="font-display text-gm-cyan mb-4 text-xl">
                        <Names text={localize(group.title, language)} language={language} />
                    </h2>
                    <div className="grid gap-4 md:grid-cols-2">
                        {group.entries.map(entry => (
                            // `min-w-0`: a grid item is at least as wide as its longest line of code
                            // unless told otherwise, which pushed every card off a phone's screen.
                            <article
                                key={entry.id}
                                id={`entry-${entry.id}`}
                                className="gm-panel @container min-w-0 scroll-mt-24 p-4">
                                <EntryName name={entry.name} language={language} />
                                <p className="text-gm-ink-soft mt-1 text-sm">
                                    <InlineText text={entry.summary} language={language} />
                                </p>
                                {entry.syntax ? (
                                    <div className="bg-gm-void border-gm-line mt-3 flex items-start gap-2 rounded-[0.75rem] border px-3 py-1.5">
                                        <CodeLine
                                            line={entry.syntax}
                                            language={language}
                                            className="min-w-0 flex-1 py-1.5 leading-5 [overflow-wrap:anywhere] whitespace-pre-wrap"
                                        />
                                        <CopyButton
                                            text={plainLine(entry.syntax, language)}
                                            label={t("cheat.copy")}
                                            copiedLabel={t("cheat.copied")}
                                        />
                                    </div>
                                ) : null}
                                {entry.parts && entry.parts.length > 0 ? (
                                    // Label and meaning side by side where the card has the room, else
                                    // the meaning under its label (a phone, two columns on a tablet).
                                    <dl className="mt-3 grid grid-cols-1 gap-x-3 gap-y-1 text-sm @sm:grid-cols-[auto_1fr]">
                                        {entry.parts.map(([label, meaning], index) => (
                                            <div key={index} className="contents">
                                                <dt className="text-gm-gold [font-family:var(--font-code)] text-xs leading-5 [overflow-wrap:anywhere] rtl:text-right">
                                                    <PartLabel line={label} language={language} />
                                                </dt>
                                                <dd className="text-gm-ink-soft min-w-0 @max-sm:mb-1.5">
                                                    <InlineText text={meaning} language={language} />
                                                </dd>
                                            </div>
                                        ))}
                                    </dl>
                                ) : null}
                                <ul className="mt-3 flex flex-col gap-2" role="list">
                                    {entry.examples.map(([code, description], index) => (
                                        <li key={index} className="flex items-start gap-2">
                                            <div className="min-w-0 flex-1">
                                                <CodeLine
                                                    line={code}
                                                    language={language}
                                                    className="block w-fit max-w-full [overflow-wrap:anywhere] whitespace-pre-wrap"
                                                />
                                                <span className="text-gm-ink-dim block text-xs">
                                                    <InlineText text={description} language={language} />
                                                </span>
                                            </div>
                                            <CopyButton
                                                text={plainLine(code, language)}
                                                label={t("cheat.copy")}
                                                copiedLabel={t("cheat.copied")}
                                            />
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
