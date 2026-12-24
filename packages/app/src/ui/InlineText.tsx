import { textIn, type Localized } from "@mastery/i18n/text";

export interface InlineTextProps {
    text: string | Localized;
    language: string;
}

/** A content text on a shared screen: `` `code` `` in it stands in code type. */
export function InlineText({ text, language }: InlineTextProps) {
    return textIn(text, language)
        .split(/`([^`]+)`/)
        .map((part, index) =>
            index % 2 === 1 ? (
                <code key={index} className="[font-family:var(--font-code)] text-[0.95em] [overflow-wrap:anywhere]">
                    {part}
                </code>
            ) : (
                part
            ),
        );
}
