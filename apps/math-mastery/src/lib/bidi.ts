import { isRightToLeft } from "@mastery/i18n/languages";

/**
 * Maths outside `$…$` in a right-to-left sentence. "3 + x" or "-5" between Persian words would come out as
 * "x + 3" and "5-", because signs and brackets take the direction of the sentence. Every such run is
 * therefore wrapped in invisible isolates (U+2066 … U+2069), which browsers honour in text, in
 * attributes and in SVG alike. Formulas in `$…$` and `code` are islands by CSS and stay as they are.
 */

const START = "\u2066";
const END = "\u2069";

/** What stays as it is: formulas, code, and runs that are isolated already. */
const ISLAND = /(?<!\\)\$[^$]+(?<!\\)\$|`[^`]+`|[\u2066-\u2068][^\u2069]*\u2069/g;
/**
 * A signed Persian number, or a stretch without Persian letters, digits and punctuation. Stretches of
 * bare Persian numbers are left alone: "۱۲ · ۳" in a line of counts reads from the right.
 */
const RUN =
    /[-−+±][۰-۹][۰-۹٫٬]*[%٪]?|(?:(?![-−+±][۰-۹])[^\u0600-\u06ff\u0750-\u077f\u200c\ufb50-\ufdff\ufe70-\ufeff«»])+/g;
/** Spaces and sentence marks around a run belong to the sentence. */
const EDGES = /^([\s.,:;!?*·…"'“”„–—/)\]}]*)(.*?)([\s.,:;!?*·…"“”„([{]*)$/s;

const count = (text: string, char: string): number => text.split(char).length - 1;

function isolateRun(run: string): string {
    let [, before = "", inner = "", after = ""] = EDGES.exec(run) ?? [];
    // A bracket whose partner stands behind Persian words is the sentence's: "(برای x = 2)".
    if (inner.startsWith("(") && count(inner, "(") > count(inner, ")")) {
        before += "(";
        inner = inner.slice(1);
    }
    if (inner.endsWith(")") && count(inner, ")") > count(inner, "(")) {
        after = `)${after}`;
        inner = inner.slice(0, -1);
    }
    // Plain words and plain numbers read the same either way.
    const mixed = /[\p{L}\p{N}]/u.test(inner) && !/^(?:[\p{L}\s]+|\p{N}+)$/u.test(inner);
    return mixed ? `${before}${START}${inner}${END}${after}` : run;
}

/** A text ready to be shown: in a right-to-left language, with its bare formulas and signed numbers isolated. */
export function isolateMath(text: string, language: string): string {
    if (!isRightToLeft(language)) return text;
    let out = "";
    let from = 0;
    for (const island of text.matchAll(ISLAND)) {
        out += text.slice(from, island.index).replace(RUN, isolateRun) + island[0];
        from = island.index + island[0].length;
    }
    return out + text.slice(from).replace(RUN, isolateRun);
}
