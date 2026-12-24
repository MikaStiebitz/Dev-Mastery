"use client";

import { hasRightToLeft } from "@mastery/i18n/bidi";
import { textIn } from "@mastery/i18n/text";
import { AlertTriangle, Check, Copy, ExternalLink, Info, Lightbulb } from "lucide-react";
import { useState } from "react";

import { RichText } from "~/components/RichText";
import type { Block, LessonLevel } from "~/content/types";
import { useI18n } from "~/contexts/LanguageContext";

function CodeBlock({ code, label }: { code: string; label?: string }) {
    const { t } = useI18n();
    const [copied, setCopied] = useState(false);
    const copy = async () => {
        try {
            await navigator.clipboard.writeText(code);
            setCopied(true);
            setTimeout(() => setCopied(false), 1800);
        } catch {
            // Clipboard blocked: the text is selectable anyway.
        }
    };
    return (
        <figure className="gm-inset overflow-hidden">
            <figcaption className="border-gm-line bg-gm-deep flex items-center justify-between gap-3 border-b-2 px-3 py-1.5">
                <span className="text-gm-ink-dim font-[family-name:var(--font-code)] text-xs">
                    {label ?? t("lesson.code")}
                </span>
                <button
                    type="button"
                    onClick={copy}
                    className="text-gm-ink-soft hover:text-gm-ink focus-visible:outline-gm-cyan inline-flex min-h-8 cursor-pointer items-center gap-1.5 rounded-md px-1.5 text-xs font-semibold focus-visible:outline-2">
                    {copied ? (
                        <Check className="h-3.5 w-3.5" aria-hidden="true" />
                    ) : (
                        <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                    )}
                    {copied ? t("lesson.copied") : t("lesson.copy")}
                </button>
            </figcaption>
            <pre className="gm-scroll overflow-x-auto p-3.5 font-[family-name:var(--font-code)] text-[0.82rem] leading-relaxed">
                <code>{code}</code>
            </pre>
        </figure>
    );
}

function PromptBox({ text, label, tone }: { text: string; label?: string; tone?: "weak" | "good" }) {
    const { t } = useI18n();
    const accent =
        tone === "weak" ? "border-gm-coral-edge" : tone === "good" ? "border-gm-lime-edge" : "border-gm-grape-hi";
    const tag = tone === "weak" ? t("lesson.weak") : tone === "good" ? t("lesson.good") : null;
    return (
        <figure className={`bg-gm-deep rounded-[0.9rem] border-2 px-4 py-3 ${accent}`}>
            {(label || tag) && (
                <figcaption
                    className={`mb-1 text-xs font-bold tracking-wide uppercase ${
                        tone === "weak" ? "text-gm-coral" : tone === "good" ? "text-gm-lime" : "text-gm-grape-hi"
                    }`}>
                    {label ?? tag}
                </figcaption>
            )}
            <blockquote className="text-gm-ink leading-relaxed whitespace-pre-line">
                <RichText text={text} />
            </blockquote>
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
            return (
                <CodeBlock
                    code={block.code}
                    label={block.label === undefined ? undefined : textIn(block.label, language)}
                />
            );
        case "prompt":
            return (
                <PromptBox
                    text={pick(block.text)}
                    label={block.label ? pick(block.label) : undefined}
                    tone={block.tone}
                />
            );
        case "compare":
            return (
                <div className="grid gap-3">
                    <div className="grid gap-3 md:grid-cols-2">
                        <PromptBox text={pick(block.weak)} tone="weak" />
                        <PromptBox text={pick(block.good)} tone="good" />
                    </div>
                    {block.note && (
                        <p className="text-gm-ink-soft text-sm leading-relaxed">
                            <strong className="text-gm-ink">{t("lesson.why")}: </strong>
                            <RichText text={pick(block.note)} />
                        </p>
                    )}
                </div>
            );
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
