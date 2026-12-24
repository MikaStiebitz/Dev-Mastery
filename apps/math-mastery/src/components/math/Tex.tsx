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

/** A formula, typeset by KaTeX (with MathML for screen readers). */
export function Tex({ tex, display = false, className }: { tex: string; display?: boolean; className?: string }) {
    const { language } = useI18n();
    const html = useMemo(() => renderTex(localizeTex(tex, language), display), [tex, display, language]);
    const Tag = display ? "div" : "span";
    return <Tag className={className} dangerouslySetInnerHTML={{ __html: html }} />;
}
