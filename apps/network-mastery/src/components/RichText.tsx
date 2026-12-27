import { Fragment, type ReactNode } from "react";

interface Piece {
    style: "plain" | "bold" | "code";
    text: string;
}

/**
 * The only markup a content string may use: `code` in backticks and **bold**. Everything else is
 * plain text (never HTML), so content can never inject markup.
 */
function piecesOf(text: string): Piece[] {
    const pieces: Piece[] = [];
    const pattern = /(`[^`]+`|\*\*[^*]+\*\*)/g;
    let last = 0;
    for (const match of text.matchAll(pattern)) {
        const index = match.index ?? 0;
        if (index > last) pieces.push({ style: "plain", text: text.slice(last, index) });
        const token = match[0];
        pieces.push(
            token.startsWith("`")
                ? { style: "code", text: token.slice(1, -1) }
                : { style: "bold", text: token.slice(2, -2) },
        );
        last = index + token.length;
    }
    if (last < text.length) pieces.push({ style: "plain", text: text.slice(last) });
    return pieces;
}

function show({ style, text }: Piece, key: number): ReactNode {
    if (style === "plain") return <Fragment key={key}>{text}</Fragment>;
    if (style === "bold")
        return (
            <strong key={key} className="text-gm-ink font-semibold">
                {text}
            </strong>
        );
    return (
        <code
            key={key}
            // On a box in the chip's own colour the chip would be a gap in the line.
            className="bg-gm-deep text-gm-ink rounded-md px-1.5 py-0.5 font-[family-name:var(--font-code)] text-[0.88em] [overflow-wrap:anywhere] [.bg-gm-deep_&]:bg-gm-night">
            {text}
        </code>
    );
}

export function RichText({ text, className }: { text: string; className?: string }) {
    return <span className={className}>{piecesOf(text).map(show)}</span>;
}
