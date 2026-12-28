"use client";

import { latinDigits } from "@mastery/i18n/numbers";
import { plainValue } from "@mastery/i18n/typing";
import { useCallback, useEffect, useImperativeHandle, useRef, useState, type KeyboardEvent, type Ref } from "react";

import { useI18n } from "~/contexts/LanguageContext";
import type { RunResult, Session } from "~/shell/session";

import { Pager } from "./Pager";
import { shortcutLetter } from "./shortcuts";

export { shortcutLetter };

type Entry =
    | { k: "cmd"; path: string; text: string }
    | { k: "out"; stream: "out" | "err"; text: string }
    /** The welcome line: its text comes from the prop, so it follows a language switch. */
    | { k: "note" };

export interface TerminalHandle {
    focus(): void;
    /** Types and runs a line, as if the learner had (used by the example buttons). */
    run(line: string): void;
}

export interface TerminalViewProps {
    session: Session;
    /** After every command, with its result. */
    onRun?: (result: RunResult) => void;
    /** `nano file`: the page opens its editor for this absolute path. */
    onEdit?: (path: string) => void;
    /** A line shown above the first prompt. */
    welcome?: string;
    disabled?: boolean;
    label: string;
    className?: string;
    handle?: Ref<TerminalHandle>;
    autoFocus?: boolean;
}

/** Colour and cursor codes (`printf '\033[31m...'`): a real terminal acts on them, this screen leaves them out. */
const ANSI_CODES = /\u001b\[[0-9;?]*[A-Za-z]/g;

/**
 * Phones "improve" what is typed: curly quotes, and a long dash for two hyphens. A Persian or Hindi
 * keyboard writes ۷۵۵ or ७५५. A shell needs the plain characters, so they are put back as they come in.
 */
export function plainTyping(text: string): string {
    return latinDigits(text)
        .replace(/[\u2018\u2019\u201A]/g, "'")
        .replace(/[\u201C\u201D\u201E\u00AB\u00BB]/g, '"')
        .replace(/\u2014/g, "--")
        .replace(/\u2013/g, "-")
        .replace(/\u2026/g, "...");
}

/**
 * The terminal: a prompt that is a real text field, with history on the arrow keys and completion on
 * Tab. All commands run in the in-memory Session; nothing here touches the visitor's machine.
 */
export function TerminalView({ session, onRun, onEdit, welcome, disabled, label, className = "", handle, autoFocus }: TerminalViewProps) {
    const { language } = useI18n();
    const [entries, setEntries] = useState<Entry[]>(() => [{ k: "note" }]);
    const [value, setValue] = useState("");
    const [path, setPath] = useState(() => session.prompt().path);
    /** The text `less` or `man` is showing; the screen is behind it until `q`. */
    const [pager, setPager] = useState<RunResult["pager"]>(null);
    const historyIndex = useRef<number | null>(null);
    const draft = useRef("");
    const inputRef = useRef<HTMLInputElement>(null);
    const screenRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        const screen = screenRef.current;
        if (screen) screen.scrollTop = screen.scrollHeight;
    }, [entries, pager]);

    function closePager() {
        setPager(null);
        // The prompt is hidden until the pager is gone.
        requestAnimationFrame(() => inputRef.current?.focus({ preventScroll: true }));
    }

    useEffect(() => {
        if (autoFocus) inputRef.current?.focus();
    }, [autoFocus]);

    const submit = useCallback(
        (line: string) => {
            const before = session.prompt().path;
            session.world.language = language;
            const result = session.exec(line);
            const added: Entry[] = [{ k: "cmd", path: before, text: line }];
            for (const chunk of result.chunks) {
                const text = chunk.text.replace(ANSI_CODES, "");
                if (text !== "") added.push({ k: "out", stream: chunk.stream, text });
            }
            setEntries(current => (result.clear ? [] : [...current, ...added]));
            setPath(session.prompt().path);
            historyIndex.current = null;
            setPager(result.pager);
            if (result.editor) onEdit?.(result.editor);
            onRun?.(result);
        },
        [session, language, onRun, onEdit],
    );

    useImperativeHandle(handle, () => ({ focus: () => inputRef.current?.focus(), run: line => submit(line) }), [submit]);

    function onKeyDown(event: KeyboardEvent<HTMLInputElement>) {
        const history = session.world.history;
        if (event.key === "Enter") {
            event.preventDefault();
            const line = value;
            setValue("");
            submit(line);
        } else if (event.key === "ArrowUp") {
            event.preventDefault();
            if (history.length === 0) return;
            if (historyIndex.current === null) {
                draft.current = value;
                historyIndex.current = history.length - 1;
            } else historyIndex.current = Math.max(0, historyIndex.current - 1);
            setValue(history[historyIndex.current] ?? "");
        } else if (event.key === "ArrowDown") {
            event.preventDefault();
            if (historyIndex.current === null) return;
            if (historyIndex.current >= history.length - 1) {
                historyIndex.current = null;
                setValue(draft.current);
            } else {
                historyIndex.current += 1;
                setValue(history[historyIndex.current] ?? "");
            }
        } else if (event.key === "Tab") {
            event.preventDefault();
            const completion = session.complete(value);
            setValue(completion.line);
            if (completion.choices.length > 1) {
                setEntries(current => [
                    ...current,
                    { k: "cmd", path, text: value },
                    { k: "out", stream: "out", text: `${completion.choices.join("  ")}\n` },
                ]);
            }
        } else if (event.ctrlKey && shortcutLetter(event) === "l") {
            event.preventDefault();
            setEntries([]);
        } else if (event.ctrlKey && shortcutLetter(event) === "c") {
            // With text marked in the prompt, Ctrl+C is "copy" as everywhere else.
            const input = event.currentTarget;
            if (input.selectionStart !== input.selectionEnd) return;
            event.preventDefault();
            setEntries(current => [...current, { k: "cmd", path, text: `${value}^C` }]);
            setValue("");
        } else if (event.ctrlKey && shortcutLetter(event) === "u") {
            event.preventDefault();
            setValue("");
        }
    }

    return (
        <div
            dir="ltr"
            role="log"
            aria-label={label}
            aria-live="polite"
            className={`gm-inset flex min-h-0 flex-col overflow-hidden [font-family:var(--font-code)] text-[0.8125rem] leading-6 ${className}`}
            onClick={() => {
                // A click puts the cursor in the prompt, unless the learner is marking output to copy it.
                if (pager || window.getSelection()?.toString()) return;
                inputRef.current?.focus({ preventScroll: true });
            }}>
            <div className="flex items-center gap-1.5 border-b-2 border-gm-line px-3 py-2" aria-hidden="true">
                <span className="bg-gm-coral h-2.5 w-2.5 rounded-full" />
                <span className="bg-gm-gold h-2.5 w-2.5 rounded-full" />
                <span className="bg-gm-lime h-2.5 w-2.5 rounded-full" />
                <span className="text-gm-ink-dim ms-2 text-xs">user@mastery: {path}</span>
            </div>
            {pager ? <Pager key={`${pager.title}:${entries.length}`} request={pager} onClose={closePager} /> : null}
            <div ref={screenRef} className="gm-scroll min-h-0 flex-1 overflow-y-auto px-3 py-2" hidden={pager !== null}>
                {entries.map((entry, index) => {
                    if (entry.k === "note") {
                        return welcome ? (
                            <p key={index} dir="auto" className="text-gm-ink-dim whitespace-pre-wrap">
                                {welcome}
                            </p>
                        ) : null;
                    }
                    if (entry.k === "cmd") {
                        return (
                            <p key={index} className="break-all whitespace-pre-wrap">
                                <Prompt path={entry.path} />
                                <span className="text-gm-ink">{entry.text}</span>
                            </p>
                        );
                    }
                    return (
                        <span
                            key={index}
                            className={`block break-words whitespace-pre-wrap ${entry.stream === "err" ? "text-gm-coral" : "text-gm-ink-soft"}`}>
                            {entry.text}
                        </span>
                    );
                })}
                <label className="flex items-baseline">
                    <span className="sr-only">{label}</span>
                    <Prompt path={path} />
                    <input
                        ref={inputRef}
                        value={value}
                        disabled={disabled}
                        onChange={event => setValue(plainValue(event.target, plainTyping))}
                        onKeyDown={onKeyDown}
                        autoCapitalize="off"
                        autoComplete="off"
                        autoCorrect="off"
                        spellCheck={false}
                        enterKeyHint="go"
                        className="text-gm-ink caret-gm-cyan min-w-0 flex-1 bg-transparent outline-none disabled:opacity-60 [@media(pointer:coarse)]:text-[16px]"
                    />
                </label>
            </div>
        </div>
    );
}

function Prompt({ path }: { path: string }) {
    return (
        <span className="shrink-0 select-none">
            <span className="text-gm-lime font-semibold">user@mastery</span>
            <span className="text-gm-ink-dim">:</span>
            <span className="text-gm-cyan font-semibold">{path}</span>
            <span className="text-gm-ink-dim">$ </span>
        </span>
    );
}
