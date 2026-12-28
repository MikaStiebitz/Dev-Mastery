"use client";

import type { ReactNode } from "react";

import { useI18n } from "~/contexts/LanguageContext";

/** One line of a rustc message in the colour rustc itself would use. */
function lineClass(line: string): string {
    if (/^error(\[E\d+\])?:/.test(line)) return "text-gm-coral font-bold";
    if (/^warning(\[[a-z_]+\])?:/.test(line)) return "text-gm-gold font-bold";
    if (/^\s*-->/.test(line)) return "text-gm-grape-hi";
    if (/^\s*(= )?(help|note|hint):/.test(line) || /^help:/.test(line)) return "text-gm-lime";
    if (/^\s*\d*\s*\|\s*[\^~-]+/.test(line)) return "text-gm-coral";
    return "text-gm-ink-soft";
}

/** A message Cargo prints itself, about `Cargo.toml` or the registry, not one of rustc's. */
const FROM_CARGO = /(--> |^warning: )Cargo\.toml|^location searched:/m;

/**
 * What the compiler or Cargo says, as it prints it. The messages are curated and abridged (see
 * content/types.ts); the panel says so, so nobody mistakes it for a live run.
 */
export function Diagnostic({ message, title, caption }: { message: string; title?: string; caption?: ReactNode }) {
    const { t } = useI18n();
    return (
        <figure className="border-gm-coral-edge bg-gm-void overflow-hidden rounded-[0.85rem] border-2">
            <figcaption className="border-gm-coral-edge text-gm-coral flex flex-wrap items-center justify-between gap-x-2 border-b-2 px-4 py-1.5 text-[0.7rem] font-bold tracking-wide uppercase">
                <span>{title ?? t(FROM_CARGO.test(message) ? "code.cargo" : "code.compiler")}</span>
                <span className="text-gm-ink-dim font-normal normal-case">{t("code.abridged")}</span>
            </figcaption>
            <pre className="rs-diagnostic overflow-x-auto px-4 py-3">
                {message.split("\n").map((line, index) => (
                    <span key={index} className={`block ${lineClass(line)}`}>
                        {line === "" ? " " : line}
                    </span>
                ))}
            </pre>
            {caption && <p className="border-gm-coral-edge text-gm-ink-dim border-t-2 px-4 py-2 text-xs">{caption}</p>}
        </figure>
    );
}
