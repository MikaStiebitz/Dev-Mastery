"use client";

import katex from "katex";
import { useMemo } from "react";

import { useI18n } from "~/contexts/LanguageContext";

/**
 * Words and operator names that formulas shared by both languages spell in English. German lessons
 * show the German ones (ggT and kgV, Gegenkathete), so a formula needs no second copy.
 */
const GERMAN_TEX: readonly (readonly [string, string])[] = [
    ["\\gcd", "\\operatorname{ggT}"],
    ["\\operatorname{lcm}", "\\operatorname{kgV}"],
    ["\\text{opposite}", "\\text{Gegenkathete}"],
    ["\\text{adjacent}", "\\text{Ankathete}"],
    ["\\text{hypotenuse}", "\\text{Hypotenuse}"],
    ["\\text{distance}", "\\text{Abstand}"],
    ["\\text{favourable outcomes}", "\\text{günstige Ergebnisse}"],
    ["\\text{possible outcomes}", "\\text{mögliche Ergebnisse}"],
    ["\\text{ of }", "\\text{ von }"],
];

/** German writes 2,5 where English writes 2.5: inside math, a decimal point between digits becomes {,}. */
export function localizeTex(tex: string, language: string): string {
    if (language !== "de") return tex;
    let out = tex.replace(/(\d)\.(\d)/g, "$1{,}$2");
    for (const [en, de] of GERMAN_TEX) out = out.split(en).join(de);
    return out;
}

const cache = new Map<string, string>();

export function renderTex(tex: string, display = false): string {
    const key = `${display ? "D" : "I"}${tex}`;
    let html = cache.get(key);
    if (html === undefined) {
        html = katex.renderToString(tex, {
            displayMode: display,
            throwOnError: false,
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
