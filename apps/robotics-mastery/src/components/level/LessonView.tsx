"use client";

import { hasRightToLeft, isolateWords } from "@mastery/i18n/bidi";
import { textIn } from "@mastery/i18n/text";
import { AlertTriangle, Check, Copy, ExternalLink, Info, Lightbulb } from "lucide-react";
import { Fragment, useState } from "react";

import { Demo } from "~/components/demos/Demos";
import { RichText } from "~/components/RichText";
import type { Block, LessonLevel, Localized } from "~/content/types";
import { useI18n } from "~/contexts/LanguageContext";
import { codeParts, codeText } from "~/lib/code";

function CodeBlock({ code, label, comments = [] }: { code: string; label: string; comments?: readonly Localized[] }) {
    const { t, language } = useI18n();
    const [copied, setCopied] = useState(false);
    const parts = codeParts(code, comments, language);
    const copy = async () => {
        try {
            await navigator.clipboard.writeText(codeText(parts));
            setCopied(true);
            setTimeout(() => setCopied(false), 1800);
        } catch {
            // Clipboard blocked: the text is selectable anyway.
        }
    };
    return (
        <figure className="gm-inset overflow-hidden">
            <figcaption className="border-gm-line bg-gm-deep flex items-center justify-between gap-3 border-b-2 py-0.5 ps-3 pe-1.5">
                <span className="text-gm-ink-dim font-[family-name:var(--font-code)] text-xs">{label}</span>
                <button
                    type="button"
                    onClick={copy}
                    className="text-gm-ink-soft hover:text-gm-ink focus-visible:outline-gm-cyan inline-flex min-h-10 cursor-pointer items-center gap-1.5 rounded-md px-2 text-xs font-semibold focus-visible:outline-2">
                    {copied ? (
                        <Check className="h-3.5 w-3.5" aria-hidden="true" />
                    ) : (
                        <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                    )}
                    {copied ? t("lesson.copied") : t("lesson.copy")}
                </button>
            </figcaption>
            <pre className="gm-scroll overflow-x-auto p-3.5 font-[family-name:var(--font-code)] text-[0.82rem] leading-relaxed">
                <code>
                    {parts.map((part, index) =>
                        part.comment ? (
                            <bdi key={index}>{part.text}</bdi>
                        ) : (
                            <Fragment key={index}>{part.text}</Fragment>
                        ),
                    )}
                </code>
            </pre>
        </figure>
    );
}

export type FormulaPart = { aligned: true; text: string } | { aligned: false; lines: string[][] };

/**
 * A formula's paragraphs (split at blank lines). A matrix or a diagram is drawn with spaces, so it
 * keeps every one of them (`aligned`); in an ordinary line, a wide gap separates formulas that
 * stand side by side, and those may wrap below each other on a narrow screen.
 */
export function formulaParts(tex: string): FormulaPart[] {
    return tex.split(/\n[ \t]*\n/).map(paragraph => {
        const lines = paragraph.split("\n");
        const aligned =
            lines.length > 1 &&
            (lines.some(line => /^\s+\S/.test(line)) || lines.every(line => /^\|.*\|$/.test(line.trim())));
        if (aligned) return { aligned: true, text: paragraph };
        return { aligned: false, lines: lines.map(line => line.trim().split(/\s{3,}/)) };
    });
}

function Formula({ tex, note }: { tex: string; note?: string }) {
    return (
        <figure className="bg-gm-deep border-gm-grape-edge grid gap-1.5 rounded-[0.9rem] border-2 px-4 py-3.5 text-center">
            <div
                dir="ltr"
                className="text-gm-cyan grid min-w-0 gap-3 font-[family-name:var(--font-code)] text-[clamp(1rem,4.4vw,1.15rem)] leading-relaxed font-bold">
                {formulaParts(tex).map((part, index) =>
                    part.aligned ? (
                        // Focusable, so a matrix wider than a phone can be scrolled with the keyboard too.
                        <pre
                            key={index}
                            tabIndex={0}
                            className="gm-scroll focus-visible:outline-gm-cyan mx-auto max-w-full overflow-x-auto rounded-sm py-1 text-start font-[family-name:var(--font-code)] text-[clamp(0.8rem,2.9vw,1.15rem)] leading-snug focus-visible:outline-2 focus-visible:outline-offset-2">
                            {part.text}
                        </pre>
                    ) : (
                        <div key={index} className="grid gap-0.5">
                            {part.lines.map((chunks, line) => (
                                <p key={line} className="flex flex-wrap justify-center gap-x-8">
                                    {chunks.map((chunk, at) => (
                                        <span key={at} className="[overflow-wrap:anywhere]">
                                            {chunk}
                                        </span>
                                    ))}
                                </p>
                            ))}
                        </div>
                    ),
                )}
            </div>
            {note && (
                <figcaption className="text-gm-ink-soft text-sm leading-relaxed">
                    <RichText text={note} />
                </figcaption>
            )}
        </figure>
    );
}

/**
 * A control loop as a chain of its parts. The line under it leads from the last part back to the
 * comparison "(−)"; it is a border, so it fits words of any length and script.
 */
function Loop({ chain, note }: { chain: readonly string[]; note?: string }) {
    const [first, ...others] = chain;
    return (
        <figure className="bg-gm-deep border-gm-grape-edge grid gap-1.5 rounded-[0.9rem] border-2 px-4 py-3.5 text-center">
            <div
                dir="ltr"
                tabIndex={0}
                className="gm-scroll text-gm-cyan focus-visible:outline-gm-cyan mx-auto max-w-full overflow-x-auto rounded-sm py-1 font-[family-name:var(--font-code)] text-[clamp(0.8rem,2.9vw,1.15rem)] leading-snug font-bold whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2">
                <div className="flex w-max">
                    <span className="pe-[1ch]">
                        <bdi>{first}</bdi> →
                    </span>
                    <span>
                        <span>(−)</span>
                        {others.map((part, index) => (
                            <Fragment key={index}>
                                {" → "}
                                <bdi>{part}</bdi>
                            </Fragment>
                        ))}
                        <span
                            className="border-gm-cyan relative ms-[1.5ch] me-[1ch] mt-1.5 block h-[0.8em] border-x-2 border-b-2"
                            aria-hidden="true">
                            <span className="absolute start-0 -top-1.5 h-0 w-0 -translate-x-[calc(50%+1px)] border-x-[5px] border-b-[7px] border-x-transparent border-b-current" />
                        </span>
                    </span>
                </div>
            </div>
            {note && (
                <figcaption className="text-gm-ink-soft text-sm leading-relaxed">
                    <RichText text={note} />
                </figcaption>
            )}
        </figure>
    );
}

const CALLOUT = {
    tip: { icon: Lightbulb, border: "border-gm-lime-edge", text: "text-gm-lime" },
    warn: { icon: AlertTriangle, border: "border-gm-coral-edge", text: "text-gm-coral" },
    note: { icon: Info, border: "border-gm-grape-hi", text: "text-gm-grape-hi" },
} as const;

function BlockView({ block }: { block: Block }) {
    const { t, pick, language } = useI18n();
    switch (block.type) {
        case "h":
            return (
                <h3 className="font-display text-gm-ink mt-4 text-xl leading-snug">
                    <RichText text={pick(block.text)} />
                </h3>
            );
        case "p":
            return (
                <p className="text-gm-ink-soft leading-[1.7]">
                    <RichText text={pick(block.text)} />
                </p>
            );
        case "list": {
            const Tag = block.ordered ? "ol" : "ul";
            return (
                <Tag
                    className={`text-gm-ink-soft grid gap-2 ps-6 leading-relaxed ${block.ordered ? "list-decimal" : "list-disc"} marker:text-gm-cyan`}>
                    {block.items.map((item, index) => (
                        <li key={index} className="ps-1">
                            <RichText text={pick(item)} />
                        </li>
                    ))}
                </Tag>
            );
        }
        case "code":
            return <CodeBlock code={block.code} label={block.label} comments={block.comments} />;
        case "formula":
            return (
                <Formula
                    tex={isolateWords(textIn(block.tex, language))}
                    note={block.note ? pick(block.note) : undefined}
                />
            );
        case "loop":
            return (
                <Loop
                    chain={block.chain.map(part => textIn(part, language))}
                    note={block.note ? pick(block.note) : undefined}
                />
            );
        case "demo":
            return <Demo demo={block.demo} caption={block.caption} />;
        case "callout": {
            const style = CALLOUT[block.tone];
            const Icon = style.icon;
            return (
                <aside className={`bg-gm-deep flex gap-3 rounded-[0.9rem] border-2 px-4 py-3 ${style.border}`}>
                    <Icon className={`mt-1 h-5 w-5 shrink-0 ${style.text}`} aria-hidden="true" />
                    <div className="min-w-0">
                        <p className={`text-sm font-bold ${style.text}`}>
                            {block.title ? pick(block.title) : t(`lesson.tone.${block.tone}`)}
                        </p>
                        <p className="text-gm-ink mt-0.5 leading-relaxed">
                            <RichText text={pick(block.text)} />
                        </p>
                    </div>
                </aside>
            );
        }
        case "table":
            return (
                <div className="gm-inset gm-scroll overflow-x-auto">
                    <table className="w-full min-w-[28rem] border-collapse text-start text-sm">
                        <thead>
                            <tr className="border-gm-line bg-gm-deep border-b-2">
                                {block.head.map((cell, index) => (
                                    <th key={index} scope="col" className="text-gm-ink px-3 py-2 text-start font-bold">
                                        <RichText text={pick(cell)} />
                                    </th>
                                ))}
                            </tr>
                        </thead>
                        <tbody>
                            {block.rows.map((row, rowIndex) => (
                                <tr key={rowIndex} className="border-gm-line border-b last:border-b-0">
                                    {row.map((cell, index) => (
                                        <td key={index} className="text-gm-ink-soft px-3 py-2 align-top leading-snug">
                                            <RichText text={pick(cell)} />
                                        </td>
                                    ))}
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            );
        case "links":
            return (
                <section aria-label={t("lesson.sources")}>
                    <h3 className="text-gm-ink-dim mb-2 text-sm font-bold tracking-wide uppercase">
                        {t("lesson.sources")}
                    </h3>
                    <ul className="grid gap-2">
                        {block.items.map(item => (
                            <li key={item.href}>
                                <a
                                    href={item.href}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="text-gm-cyan hover:text-gm-ink focus-visible:outline-gm-cyan inline-flex items-start gap-2 rounded-md font-semibold underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-2">
                                    {/* Not the first letter decides: "Modern Robotics، فصل ۳" is Persian. */}
                                    <bdi dir={hasRightToLeft(textIn(item.label, language)) ? "rtl" : "ltr"}>
                                        {textIn(item.label, language)}
                                    </bdi>
                                    <ExternalLink className="mt-1 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                                </a>
                                {item.note && <span className="text-gm-ink-dim block text-sm">{pick(item.note)}</span>}
                            </li>
                        ))}
                    </ul>
                </section>
            );
    }
}

/** A lesson: the blocks, the takeaways, and a button that marks it done once it was read to the end. */
export function LessonView({ level, done, onFinish }: { level: LessonLevel; done: boolean; onFinish: () => void }) {
    const { t, pick } = useI18n();
    return (
        <div className="gm-panel p-5 sm:p-8">
            <div className="lesson-measure grid gap-5">
                {level.blocks.map((block, index) => (
                    <BlockView key={index} block={block} />
                ))}
                <section
                    className="bg-gm-deep border-gm-cyan-edge mt-2 rounded-[1rem] border-2 p-5"
                    aria-labelledby={`take-${level.id}`}>
                    <h3 id={`take-${level.id}`} className="font-display text-gm-cyan text-lg">
                        {t("lesson.takeaways")}
                    </h3>
                    <ul className="text-gm-ink mt-3 grid gap-2">
                        {level.takeaways.map((item, index) => (
                            <li key={index} className="flex gap-3 leading-relaxed">
                                <Check
                                    className="text-gm-lime mt-1 h-4 w-4 shrink-0"
                                    strokeWidth={3}
                                    aria-hidden="true"
                                />
                                <span>
                                    <RichText text={pick(item)} />
                                </span>
                            </li>
                        ))}
                    </ul>
                </section>
                <div className="flex justify-end">
                    <button
                        type="button"
                        onClick={onFinish}
                        disabled={done}
                        className="btn-arcade btn-arcade-lime btn-arcade-sm">
                        <Check className="h-4 w-4" aria-hidden="true" />
                        {done ? t("lesson.finished") : t("lesson.finish")}
                    </button>
                </div>
            </div>
        </div>
    );
}
