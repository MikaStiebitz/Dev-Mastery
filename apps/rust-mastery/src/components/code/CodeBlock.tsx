"use client";

import { commentWords, isolateRuns } from "@mastery/i18n/bidi";
import { Play } from "lucide-react";
import type { ReactNode } from "react";

import { useI18n } from "~/contexts/LanguageContext";
import { highlight, TOKEN_CLASS, type Token } from "~/lib/highlight";
import { playgroundHref } from "~/lib/playground";

export type LineMark = "selected" | "right" | "wrong" | "replace";

const MARK_CLASS: Record<LineMark, string> = {
    selected: "bg-gm-grape/30",
    right: "bg-gm-lime/20",
    wrong: "bg-gm-coral/25",
    replace: "bg-gm-gold/15",
};

export interface CodeBlockProps {
    code: string;
    /** Number the lines (the default): tasks refer to "line 4". */
    numbered?: boolean;
    /** Visual marks by 1-based line number. */
    marks?: Readonly<Record<number, LineMark>>;
    /** Turns every line into a toggle; the lines for which this returns true can be chosen. */
    onToggleLine?: (line: number) => void;
    disabledLines?: boolean;
    caption?: ReactNode;
    /** Adds the "Open in Playground" link for a program with `fn main`. */
    playground?: boolean;
    /** What the program prints, shown under it. */
    output?: string;
    label?: string;
    /** The id of the element that names the block, when there is no `label`. */
    labelledBy?: string;
    className?: string;
}

/** The slashes of a comment, with code that is commented out and the error it gives. */
const COMMENT = /^.*\/\/\s*(?:error\[E\d+\]:\s*)?/;

/** A token's text; the words of a comment in a right-to-left language run the other way. */
function TokenText({ token }: { token: Token }): ReactNode {
    const words = token.kind === "comment" ? commentWords(token.text, COMMENT) : null;
    if (words === null) return token.text;
    return (
        <>
            {token.text.slice(0, words)}
            <bdi dir="rtl">{isolateRuns(token.text.slice(words), "fa")}</bdi>
        </>
    );
}

/**
 * Rust source in the cabinet's panel: a gutter, light highlighting, optional line choice and marks.
 * Horizontal scroll instead of wrapping, so columns line up as in an editor.
 */
export function CodeBlock({
    code,
    numbered = true,
    marks,
    onToggleLine,
    disabledLines,
    caption,
    playground,
    output,
    label,
    labelledBy,
    className = "",
}: CodeBlockProps) {
    const { t } = useI18n();
    const lines = highlight(code);
    const canPlay = playground && /\bfn\s+main\s*\(/.test(code);

    return (
        <figure className={`gm-inset overflow-hidden rounded-[0.85rem] ${className}`}>
            <div
                dir="ltr"
                role={onToggleLine || label ? "group" : undefined}
                aria-label={label}
                aria-labelledby={label ? undefined : labelledBy}
                className="rs-code overflow-x-auto py-2">
                <ol className="min-w-max">
                    {lines.map((tokens, index) => {
                        const number = index + 1;
                        const mark = marks?.[number];
                        const content = (
                            <>
                                {numbered && (
                                    <span
                                        aria-hidden="true"
                                        className="text-gm-ink-dim/70 w-9 shrink-0 pe-3 text-end tabular-nums select-none">
                                        {number}
                                    </span>
                                )}
                                <span className="pe-4 whitespace-pre">
                                    {tokens.length === 0
                                        ? " "
                                        : tokens.map((token, tokenIndex) => (
                                              <span key={tokenIndex} className={TOKEN_CLASS[token.kind]}>
                                                  <TokenText token={token} />
                                              </span>
                                          ))}
                                </span>
                            </>
                        );
                        const base = `flex min-w-full items-baseline ${mark ? MARK_CLASS[mark] : ""}`;
                        return (
                            <li key={index}>
                                {onToggleLine ? (
                                    <button
                                        type="button"
                                        disabled={disabledLines}
                                        aria-pressed={mark === "selected" || mark === "right" || mark === "wrong"}
                                        aria-label={t("code.line", { n: String(number) })}
                                        onClick={() => onToggleLine(number)}
                                        className={`${base} focus-visible:outline-gm-cyan hover:bg-gm-deep w-full cursor-pointer text-start transition-colors duration-100 focus-visible:outline-2 focus-visible:-outline-offset-2 disabled:cursor-default disabled:hover:bg-transparent`}>
                                        {content}
                                    </button>
                                ) : (
                                    <div className={base}>{content}</div>
                                )}
                            </li>
                        );
                    })}
                </ol>
            </div>
            {output !== undefined && (
                <div className="border-gm-line border-t-2 px-4 py-2">
                    <p className="text-gm-ink-dim mb-1 text-[0.7rem] font-bold tracking-wide uppercase">
                        {t("code.output")}
                    </p>
                    <pre className="rs-code text-gm-ink-soft whitespace-pre-wrap">{output}</pre>
                </div>
            )}
            {(caption || canPlay) && (
                <figcaption className="border-gm-line text-gm-ink-dim flex flex-wrap items-center justify-between gap-2 border-t-2 px-4 py-2 text-xs">
                    <span className="min-w-0">{caption}</span>
                    {canPlay && (
                        <a
                            href={playgroundHref(code)}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-gm-cyan hover:text-gm-ink focus-visible:outline-gm-cyan inline-flex items-center gap-1.5 font-semibold focus-visible:outline-2 focus-visible:outline-offset-2">
                            <Play className="h-3.5 w-3.5" aria-hidden="true" />
                            {t("code.playground")}
                        </a>
                    )}
                </figcaption>
            )}
        </figure>
    );
}
