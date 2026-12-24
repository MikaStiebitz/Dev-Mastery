import { Fragment, type ReactNode } from "react";

/**
 * The only markup a content string may use: `code` in backticks and **bold**. Everything else is
 * plain text (never HTML), so content can never inject markup.
 */
export function renderInline(text: string): ReactNode[] {
    const parts: ReactNode[] = [];
    const pattern = /(`[^`]+`|\*\*[^*]+\*\*)/g;
    let last = 0;
    let key = 0;
    for (const match of text.matchAll(pattern)) {
        const index = match.index ?? 0;
        if (index > last) parts.push(<Fragment key={key++}>{text.slice(last, index)}</Fragment>);
        const token = match[0];
        if (token.startsWith("`")) {
            parts.push(
                <code
                    key={key++}
                    className="bg-gm-deep text-gm-ink rounded-md px-1.5 py-0.5 font-[family-name:var(--font-code)] text-[0.88em] [overflow-wrap:anywhere]">
                    {token.slice(1, -1)}
                </code>,
            );
        } else {
            parts.push(
                <strong key={key++} className="text-gm-ink font-semibold">
                    {renderInline(token.slice(2, -2))}
                </strong>,
            );
        }
        last = index + token.length;
    }
    if (last < text.length) parts.push(<Fragment key={key++}>{text.slice(last)}</Fragment>);
    return parts;
}

export function RichText({ text, className }: { text: string; className?: string }) {
    return <span className={className}>{renderInline(text)}</span>;
}
