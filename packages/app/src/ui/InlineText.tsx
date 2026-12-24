import { isRightToLeft } from "@mastery/i18n/languages";
import { textIn, type Localized } from "@mastery/i18n/text";

const RIGHT_TO_LEFT = /[\u0590-\u08ff\ufb1d-\ufdff\ufe70-\ufefc]/;

export interface InlineTextProps {
    text: string | Localized;
    language: string;
}

/**
 * A content text on a shared screen: `` `code` `` in it stands in code type. On a right-to-left page a
 * text without one word of it (a command, a formula, an address) keeps its own order from left to
 * right: the page would show `10 / 2` as `2 / 10` and move a leading dot or bracket to the other end.
 */
export function InlineText({ text, language }: InlineTextProps) {
    const shown = textIn(text, language);
    const parts = shown.split(/`([^`]+)`/).map((part, index) =>
        index % 2 === 1 ? (
            <code key={index} className="[font-family:var(--font-code)] text-[0.95em] [overflow-wrap:anywhere]">
                {part}
            </code>
        ) : (
            part
        ),
    );
    return isRightToLeft(language) && !RIGHT_TO_LEFT.test(shown) ? <bdi dir="ltr">{parts}</bdi> : <>{parts}</>;
}
