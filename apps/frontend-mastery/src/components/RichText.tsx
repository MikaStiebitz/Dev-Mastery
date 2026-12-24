import type { ReactNode } from "react";

/**
 * The little markup the content uses: `code`, **bold** (which may hold `code`) and *emphasis*.
 * Nothing else, so a text can never carry HTML into the page.
 */
export function RichText({ text }: { text: string }) {
    const nodes: ReactNode[] = [];
    const pattern = /`[^`]+`|\*\*[^*]+\*\*|\*[^*\s](?:[^*]*[^*\s])?\*/g;
    let last = 0;
    let index = 0;
    for (let match = pattern.exec(text); match; match = pattern.exec(text)) {
        if (match.index > last) nodes.push(text.slice(last, match.index));
        const token = match[0];
        nodes.push(
            token.startsWith("`") ? (
                <code key={index++} className="fm-code">
                    {token.slice(1, -1)}
                </code>
            ) : token.startsWith("**") ? (
                <strong key={index++} className="text-gm-ink font-semibold">
                    <RichText text={token.slice(2, -2)} />
                </strong>
            ) : (
                <em key={index++}>{token.slice(1, -1)}</em>
            ),
        );
        last = match.index + token.length;
    }
    if (last < text.length) nodes.push(text.slice(last));
    return <>{nodes}</>;
}
