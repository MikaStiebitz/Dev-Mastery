"use client";

import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { Check, Copy } from "lucide-react";

import { cn } from "@mastery/ui/cn";

import type { AiTranslate } from "../../aiStrings";
import { highlight, type TokenKind } from "../../code/highlight";
import { codeLabel, detectCode } from "../../code/snippet";

const COLOUR: Readonly<Record<TokenKind, string>> = {
    comment: "text-gm-ink-dim italic",
    string: "text-gm-lime",
    number: "text-gm-gold",
    keyword: "text-gm-cyan",
    name: "text-gm-grape-hi",
    plain: "",
};

/** Code in colours. Nothing is injected as HTML. */
export function CodeText({ code, language }: { code: string; language: string }) {
    const tokens = useMemo(() => highlight(code, language), [code, language]);
    return (
        <>
            {tokens.map(
                ({ text, kind }, index): ReactNode =>
                    kind === "plain" ? (
                        text
                    ) : (
                        <span key={index} className={COLOUR[kind]}>
                            {text}
                        </span>
                    ),
            )}
        </>
    );
}

/** A piece of code in the conversation: its language, a button to copy it, and the code itself. */
export function CodeBlock({ code, language, t }: { code: string; language: string; t: AiTranslate }) {
    const [copied, setCopied] = useState(false);
    const timer = useRef(0);
    useEffect(() => () => window.clearTimeout(timer.current), []);
    const known = language && codeLabel(language) ? language : detectCode(code);
    const copy = async () => {
        try {
            await navigator.clipboard.writeText(code);
        } catch {
            // Not allowed here: the code can still be selected.
            return;
        }
        setCopied(true);
        window.clearTimeout(timer.current);
        timer.current = window.setTimeout(() => setCopied(false), 2000);
    };
    return (
        <figure className="border-gm-line bg-gm-void w-full min-w-0 overflow-hidden rounded-xl border-2" dir="ltr">
            <figcaption className="border-gm-line text-gm-ink-dim flex items-center justify-between gap-2 border-b-2 ps-3 pe-1 text-[0.7rem] font-semibold">
                <span>{codeLabel(known) ?? "Code"}</span>
                <button
                    type="button"
                    onClick={() => void copy()}
                    className="hover:text-gm-ink focus-visible:outline-gm-cyan inline-flex min-h-7 cursor-pointer items-center gap-1 rounded-md px-2 focus-visible:outline-2">
                    {copied ? (
                        <Check className="text-gm-lime h-3.5 w-3.5" aria-hidden="true" />
                    ) : (
                        <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                    )}
                    <span dir="auto" aria-live="polite">
                        {copied ? t("copied") : t("copyCode")}
                    </span>
                </button>
            </figcaption>
            {/* Reachable by keyboard, because long lines scroll. */}
            <pre
                tabIndex={0}
                className="gm-scroll text-gm-ink focus-visible:outline-gm-cyan max-h-[28rem] overflow-auto px-3 py-2 font-mono text-xs leading-relaxed [overflow-wrap:normal] focus-visible:outline-2 focus-visible:-outline-offset-2">
                <code>
                    <CodeText code={code} language={known} />
                </code>
            </pre>
        </figure>
    );
}

const TYPE = "px-3 py-2.5 font-mono text-base leading-relaxed whitespace-pre sm:text-xs";

/** A field for code: the colours lie under a text field whose own letters are invisible. */
export function CodeField({
    value,
    onChange,
    label,
    invalid,
    describedBy,
    className,
}: {
    value: string;
    onChange(value: string): void;
    label: string;
    invalid?: boolean;
    describedBy?: string;
    className?: string;
}) {
    const field = useRef<HTMLTextAreaElement>(null);
    useEffect(() => field.current?.focus(), []);
    return (
        <div
            dir="ltr"
            className={cn(
                "border-gm-line bg-gm-void focus-within:border-gm-cyan gm-scroll overflow-auto rounded-xl border-2",
                invalid && "border-gm-coral focus-within:border-gm-coral",
                className,
            )}>
            <div className="relative min-h-full w-max min-w-full">
                {/* The line break at the end gives the last, still empty line its height. */}
                <pre aria-hidden="true" className={cn(TYPE, "text-gm-ink")}>
                    <CodeText code={value} language={detectCode(value)} />
                    {"\n"}
                </pre>
                <textarea
                    ref={field}
                    value={value}
                    onChange={event => onChange(event.target.value)}
                    // Far more than may be sent, so that the learner sees what is too much, and typing stays quick.
                    maxLength={20_000}
                    wrap="off"
                    spellCheck={false}
                    autoCapitalize="off"
                    autoCorrect="off"
                    aria-label={label}
                    aria-invalid={invalid}
                    aria-describedby={describedBy}
                    placeholder={label}
                    className={cn(
                        TYPE,
                        "caret-gm-ink placeholder:text-gm-ink-dim absolute inset-0 h-full w-full resize-none overflow-hidden bg-transparent text-transparent outline-none",
                    )}
                />
            </div>
        </div>
    );
}
