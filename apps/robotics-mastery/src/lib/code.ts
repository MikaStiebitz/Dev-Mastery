import { localize, type Localized } from "@mastery/i18n/text";

import { isolateFormulas, withoutMarks } from "./bidi";

export interface CodePart {
    text: string;
    comment: boolean;
}

/**
 * Code split at its comments, which are put into the learner's language; everything else stays as it
 * is. `comments` are the English comments in the order in which they stand in `code`.
 */
export function codeParts(code: string, comments: readonly Localized[], language: string): CodePart[] {
    const parts: CodePart[] = [];
    let from = 0;
    for (const comment of comments) {
        const at = code.indexOf(comment.en, from);
        if (at < 0) continue;
        parts.push(
            { text: code.slice(from, at), comment: false },
            { text: isolateFormulas(localize(comment, language), language), comment: true },
        );
        from = at + comment.en.length;
    }
    parts.push({ text: code.slice(from), comment: false });
    return parts;
}

/** The same code for the clipboard, where invisible marks would only get in the way of a compiler. */
export const codeText = (parts: readonly CodePart[]): string => withoutMarks(parts.map(part => part.text).join(""));
