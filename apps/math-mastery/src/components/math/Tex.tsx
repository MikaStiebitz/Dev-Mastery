"use client";

import katex from "katex";
import { useMemo } from "react";

import { useI18n } from "~/contexts/LanguageContext";
import { localizeTex } from "~/lib/math/formula";

const cache = new Map<string, string>();

/** Persian and Hindi words in a formula. */
const FOREIGN_WORD = /\\text\{([^{}]*[\u0600-\u06ff\u0900-\u097f][^{}]*)\}/g;

/**
 * KaTeX knows no height for these letters and would lay a fraction bar through them. An invisible strut,
 * as high as they get and in the size they are set in, makes the room.
 */
const withRoom = (tex: string): string => tex.replace(FOREIGN_WORD, "\\text{$1\\rule[-6mu]{0pt}{24mu}}");

export function renderTex(tex: string, display = false): string {
    const key = `${display ? "D" : "I"}${tex}`;
    let html = cache.get(key);
    if (html === undefined) {
        html = katex.renderToString(withRoom(tex), {
            displayMode: display,
            throwOnError: false,
            // The words in a formula may be Persian or Hindi. KaTeX sets them in the page's font and would
            // write a warning for every letter it has no measurements for.
            strict: "ignore",
            output: "htmlAndMathml",
        });
        if (cache.size > 2000) cache.clear();
        cache.set(key, html);
    }
    return html;
}

/** Up to so many signs a formula stays on one line: "r = 5 cm" is not to be torn at its equals sign. */
const SHORT = 24;

const isShort = (tex: string): boolean => tex.replace(/\\[a-zA-Z]+/g, "x").replace(/\\.|[\s{}]/g, "").length <= SHORT;

/** The formulas of a line that \quad or \qquad sets apart. In the rows of an environment it is only a gap. */
export function formulasOf(tex: string): string[] {
    const parts = tex.split(/\\q?quad(?![a-zA-Z])/).map(part => part.trim());
    const whole = (part: string) => part.split("\\begin").length === part.split("\\end").length;
    return parts.every(part => part && whole(part)) ? parts : [tex];
}

/** A formula, typeset by KaTeX (with MathML for screen readers). */
export function Tex({ tex, display = false, className }: { tex: string; display?: boolean; className?: string }) {
    const { language } = useI18n();
    const parts = useMemo(() => {
        const local = localizeTex(tex, language);
        return (display ? formulasOf(local) : [local]).map(part => renderTex(part, display));
    }, [tex, display, language]);
    if (display) {
        // Side by side where there is room, one below the other on a phone.
        return (
            <div dir="ltr" className={`flex flex-wrap items-baseline justify-center gap-x-8 ${className ?? ""}`}>
                {parts.map((html, index) => (
                    <div key={index} className="max-w-full min-w-0" dangerouslySetInnerHTML={{ __html: html }} />
                ))}
            </div>
        );
    }
    const whole = isShort(tex) ? "whitespace-nowrap" : "";
    return (
        <span
            className={`${whole} ${className ?? ""}`.trim() || undefined}
            dangerouslySetInnerHTML={{ __html: parts[0]! }}
        />
    );
}
