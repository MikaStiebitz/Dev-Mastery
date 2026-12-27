import { localize, type Localized } from "@mastery/i18n/text";

export interface SamplePart {
    text: string;
    /** A comment or explanation in the learner's language, not code. */
    words: boolean;
}

/**
 * A code sample cut into code and words, the words in the learner's language. The words stand in the
 * code in English and are looked for in order, so a word that also appears earlier as code stays code.
 */
export function sampleParts(code: string, words: readonly Localized[], language: string): SamplePart[] {
    const parts: SamplePart[] = [];
    let rest = code;
    for (const text of words) {
        const at = rest.indexOf(text.en);
        if (at < 0) continue;
        if (at > 0) parts.push({ text: rest.slice(0, at), words: false });
        parts.push({ text: localize(text, language), words: true });
        rest = rest.slice(at + text.en.length);
    }
    if (rest) parts.push({ text: rest, words: false });
    return parts;
}
