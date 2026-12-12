"use client";

import { Plus, Send, X } from "lucide-react";
import { useEffect, useId, useRef, useState, type KeyboardEvent } from "react";

import { useI18n } from "~/contexts/LanguageContext";
import { fromRaw, prettyJson, queryPairs, rawOf, withPairs, type EditorDraft } from "~/lib/draft";
import { METHODS } from "~/sim/http";

import { TabBar } from "./Tabs";

type EditorTab = "params" | "headers" | "body" | "raw";

const HEADER_NAMES = ["Accept", "Authorization", "Content-Type", "If-Match", "If-None-Match", "Idempotency-Key", "Origin", "Access-Control-Request-Method", "X-API-Key"];

const fieldClass =
    "bg-gm-void border-gm-line text-gm-ink placeholder:text-gm-ink-dim focus-visible:outline-gm-cyan min-h-10 w-full rounded-xl border-2 px-3 font-[family-name:var(--font-code)] text-sm focus-visible:outline-3 focus-visible:outline-offset-2";

/** Rows of name and value, used for query parameters and headers. */
function PairRows({
    rows,
    onChange,
    nameLabel,
    valueLabel,
    addLabel,
    removeLabel,
    suggestions,
    emptyText,
}: {
    rows: readonly [string, string][];
    onChange: (next: [string, string][]) => void;
    nameLabel: string;
    valueLabel: string;
    addLabel: string;
    removeLabel: string;
    suggestions?: readonly string[];
    emptyText: string;
}) {
    const list = useId();
    const edit = (index: number, position: 0 | 1, text: string) => {
        const next = rows.map(row => [...row] as [string, string]);
        next[index]![position] = text;
        onChange(next);
    };
    return (
        <div className="grid gap-2">
            {suggestions && (
                <datalist id={list}>
                    {suggestions.map(name => (
                        <option key={name} value={name} />
                    ))}
                </datalist>
            )}
            {rows.length === 0 && <p className="text-gm-ink-dim text-sm">{emptyText}</p>}
            {rows.map(([name, value], index) => (
                <div
                    key={index}
                    // On a phone the name sits above its value, so neither is cut off; side by side from `sm` up.
                    className="border-gm-line grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2 border-b-2 pb-2 last-of-type:border-b-0 sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto] sm:border-b-0 sm:pb-0">
                    <input
                        className={`${fieldClass} col-start-1`}
                        value={name}
                        list={suggestions ? list : undefined}
                        aria-label={`${nameLabel} ${index + 1}`}
                        placeholder={nameLabel}
                        spellCheck={false}
                        autoCapitalize="off"
                        autoComplete="off"
                        onChange={event => edit(index, 0, event.target.value)}
                    />
                    <input
                        className={`${fieldClass} col-start-1 row-start-2 sm:col-start-2 sm:row-start-1`}
                        value={value}
                        aria-label={`${valueLabel} ${index + 1}`}
                        placeholder={valueLabel}
                        spellCheck={false}
                        autoCapitalize="off"
                        autoComplete="off"
                        onChange={event => edit(index, 1, event.target.value)}
                    />
                    <button
                        type="button"
                        onClick={() => onChange(rows.filter((_, other) => other !== index))}
                        aria-label={`${removeLabel} ${index + 1}`}
                        className="text-gm-ink-dim hover:text-gm-coral focus-visible:outline-gm-cyan col-start-2 row-span-2 row-start-1 grid h-10 w-10 cursor-pointer place-items-center rounded-full focus-visible:outline-3 focus-visible:outline-offset-2 sm:col-start-3 sm:row-span-1">
                        <X className="h-4 w-4" aria-hidden="true" />
                    </button>
                </div>
            ))}
            <button
                type="button"
                onClick={() => onChange([...rows, ["", ""]])}
                className="text-gm-cyan hover:text-gm-ink focus-visible:outline-gm-cyan inline-flex min-h-10 w-fit cursor-pointer items-center gap-1.5 rounded-lg px-1 text-sm font-bold focus-visible:outline-3 focus-visible:outline-offset-2">
                <Plus className="h-4 w-4" aria-hidden="true" />
                {addLabel}
            </button>
        </div>
    );
}

/** The raw HTTP text of the request, editable. Reformatting waits until the field loses focus. */
function RawEditor({ draft, onChange }: { draft: EditorDraft; onChange: (next: EditorDraft) => void }) {
    const { t } = useI18n();
    const [text, setText] = useState(() => rawOf(draft));
    const [valid, setValid] = useState(true);
    const area = useRef<HTMLTextAreaElement>(null);

    // Another tab (or a "follow" button) changed the draft: show it, unless this field is being typed in.
    useEffect(() => {
        if (document.activeElement !== area.current) {
            setText(rawOf(draft));
            setValid(true);
        }
    }, [draft]);

    return (
        <div className="grid gap-2">
            <textarea
                ref={area}
                value={text}
                spellCheck={false}
                aria-label={t("editor.tab.raw")}
                aria-invalid={!valid}
                rows={9}
                className={`${fieldClass} resize-y py-2 leading-relaxed whitespace-pre`}
                onChange={event => {
                    setText(event.target.value);
                    const parsed = fromRaw(event.target.value);
                    setValid(parsed.ok);
                    if (parsed.ok) onChange(parsed.draft);
                }}
                onBlur={() => {
                    setText(rawOf(draft));
                    setValid(true);
                }}
            />
            <p className={`text-xs ${valid ? "text-gm-ink-dim" : "text-gm-coral"}`}>{valid ? t("editor.raw.hint") : t("editor.raw.invalid")}</p>
        </div>
    );
}

/** The request as the learner builds it: method and address on top, then params, headers, body or the raw text. */
export function RequestEditor({
    draft,
    onChange,
    onSend,
    onReset,
}: {
    draft: EditorDraft;
    onChange: (next: EditorDraft) => void;
    onSend: () => void;
    onReset?: () => void;
}) {
    const { t } = useI18n();
    const [tab, setTab] = useState<EditorTab>("params");
    const methodId = useId();
    const urlId = useId();
    const pairs = queryPairs(draft);
    const hasBody = draft.body.trim().length > 0;
    const hasContentType = draft.headers.some(([name]) => name.trim().toLowerCase() === "content-type");

    const onUrlKey = (event: KeyboardEvent<HTMLInputElement>) => {
        if (event.key === "Enter") {
            event.preventDefault();
            onSend();
        }
    };

    const tabs = [
        { id: "params" as const, label: `${t("editor.tab.params")}${pairs.length ? ` (${pairs.length})` : ""}` },
        { id: "headers" as const, label: `${t("editor.tab.headers")}${draft.headers.length ? ` (${draft.headers.length})` : ""}` },
        { id: "body" as const, label: `${t("editor.tab.body")}${hasBody ? " •" : ""}` },
        { id: "raw" as const, label: t("editor.tab.raw") },
    ];

    return (
        <section className="gm-panel p-4" aria-label={t("editor.title")}>
            <div className="flex flex-wrap items-end gap-2">
                <div className="grid gap-1">
                    <label htmlFor={methodId} className="text-gm-ink-dim text-xs font-bold">
                        {t("editor.method")}
                    </label>
                    <select
                        id={methodId}
                        value={draft.method}
                        onChange={event => onChange({ ...draft, method: event.target.value })}
                        className={`${fieldClass} w-28 cursor-pointer font-bold`}>
                        {METHODS.map(method => (
                            <option key={method} value={method}>
                                {method}
                            </option>
                        ))}
                    </select>
                </div>
                <div className="grid min-w-48 flex-1 gap-1">
                    <label htmlFor={urlId} className="text-gm-ink-dim text-xs font-bold">
                        {t("editor.url")}
                    </label>
                    <input
                        id={urlId}
                        value={draft.url}
                        placeholder="/books"
                        spellCheck={false}
                        autoCapitalize="off"
                        autoComplete="off"
                        onChange={event => onChange({ ...draft, url: event.target.value })}
                        onKeyDown={onUrlKey}
                        className={fieldClass}
                    />
                </div>
                <button type="button" onClick={onSend} className="btn-arcade btn-arcade-lime min-h-10">
                    <Send className="h-4 w-4" aria-hidden="true" />
                    {t("editor.send")}
                </button>
            </div>
            <p className="text-gm-ink-dim mt-2 text-xs">{t("editor.host")}</p>

            <TabBar tabs={tabs} value={tab} onChange={setTab} label={t("editor.title")} className="mt-3" />
            <div role="tabpanel" className="mt-3">
                {tab === "params" && (
                    <PairRows
                        rows={pairs}
                        onChange={next => onChange(withPairs(draft, next))}
                        nameLabel={t("editor.name")}
                        valueLabel={t("editor.value")}
                        addLabel={t("editor.addParam")}
                        removeLabel={t("editor.remove")}
                        emptyText={t("editor.params.empty")}
                    />
                )}
                {tab === "headers" && (
                    <PairRows
                        rows={draft.headers}
                        onChange={next => onChange({ ...draft, headers: next })}
                        nameLabel={t("editor.name")}
                        valueLabel={t("editor.value")}
                        addLabel={t("editor.addHeader")}
                        removeLabel={t("editor.remove")}
                        suggestions={HEADER_NAMES}
                        emptyText={t("editor.headers.empty")}
                    />
                )}
                {tab === "body" && (
                    <div className="grid gap-2">
                        <textarea
                            value={draft.body}
                            spellCheck={false}
                            aria-label={t("editor.tab.body")}
                            rows={8}
                            placeholder={t("editor.body.placeholder")}
                            className={`${fieldClass} resize-y py-2 leading-relaxed`}
                            onChange={event => onChange({ ...draft, body: event.target.value })}
                        />
                        <div className="flex flex-wrap items-center gap-3">
                            <button
                                type="button"
                                onClick={() => onChange({ ...draft, body: prettyJson(draft.body) })}
                                className="btn-arcade btn-arcade-night btn-arcade-sm">
                                {t("editor.body.format")}
                            </button>
                            {hasBody && !hasContentType && <p className="text-gm-gold text-xs">{t("editor.body.noType")}</p>}
                        </div>
                    </div>
                )}
                {tab === "raw" && <RawEditor draft={draft} onChange={onChange} />}
            </div>

            {onReset && (
                <div className="border-gm-line mt-3 flex justify-end border-t-2 pt-3">
                    <button type="button" onClick={onReset} className="text-gm-ink-dim hover:text-gm-ink focus-visible:outline-gm-cyan min-h-10 cursor-pointer rounded-lg px-2 text-xs font-bold focus-visible:outline-3 focus-visible:outline-offset-2">
                        {t("editor.reset")}
                    </button>
                </div>
            )}
        </section>
    );
}
