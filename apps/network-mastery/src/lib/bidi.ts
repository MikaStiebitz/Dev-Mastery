/**
 * Technical words inside a right-to-left sentence. The browser orders `/26`, `R1(config)#` and
 * `10.0.0.0 – 10.255.255.255` by the sentence around them and shows `26/`, `#(R1(config` and the
 * range from its end. Each such piece therefore stands in its own left-to-right island.
 */

export interface Run {
    text: string;
    /** A piece that reads left to right in every language. */
    technical: boolean;
}

const RIGHT_TO_LEFT = /[\u0600-\u06ff\u0750-\u077f\ufb50-\ufdff\ufe70-\ufefc]/;

export const hasRightToLeft = (text: string): boolean => RIGHT_TO_LEFT.test(text);

/** Set around calculations and measured values in the Persian catalog (packages/i18n/tools/isolate.mjs). */
const MARKED = /(\u2066[^\u2069]*\u2069)/;

const count = (text: string, sign: string): number => text.split(sign).length - 1;

/** The quotes, brackets and stops around a word belong to the sentence, what is left to the word. */
function peel(token: string): { before: string; word: string; after: string } {
    let [, before = "", word = "", after = ""] = /^([("'«“„]*)(.*?)([.,:;!?)"'»”“،؛؟…]*)$/su.exec(token) ?? [];
    // `(config)#` and `2^(32-26)` keep their brackets, `fe80::` its colons.
    while (before.endsWith("(") && count(word, ")") > count(word, "(")) {
        before = before.slice(0, -1);
        word = `(${word}`;
    }
    while (after.startsWith(")") && count(word, "(") > count(word, ")")) {
        after = after.slice(1);
        word += ")";
    }
    if (after.startsWith("::")) {
        after = after.slice(2);
        word += "::";
    }
    return { before, word, after };
}

/** The sentence as a row of runs; joined again they are the same text. */
export function technicalRuns(text: string): Run[] {
    const runs: Run[] = [];
    const add = (piece: string, technical: boolean) => {
        if (!piece) return;
        const last = runs[runs.length - 1];
        if (last && last.technical === technical) last.text += piece;
        else runs.push({ text: piece, technical });
    };
    for (const part of text.split(MARKED)) {
        if (part.startsWith("\u2066")) add(part, true);
        else addWords(part, add);
    }
    return runs;
}

function addWords(text: string, add: (piece: string, technical: boolean) => void) {
    // Spaces and signs (`=`, `–`, `+`) after a technical word: part of it when another one follows.
    let between = "";
    let open = false;
    for (const token of text.split(/(\s+)/u)) {
        if (!token) continue;
        const { before, word, after } = peel(token);
        const technical = /[\p{Script=Latin}\d]/u.test(word) && !hasRightToLeft(word);
        if (!technical) {
            const sign = !hasRightToLeft(token) && after === "" && before === "";
            if (open && sign) {
                between += token;
                continue;
            }
            add(between + token, false);
            between = "";
            open = false;
            continue;
        }
        add(between, open && before === "");
        add(before, false);
        add(word, true);
        add(after, false);
        between = "";
        open = after === "";
    }
    add(between, false);
}
