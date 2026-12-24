import { isRightToLeft } from "@mastery/i18n/languages";
import { Fragment, type ReactNode } from "react";

import { useLanguage } from "~/contexts/LanguageContext";
import { hasRightToLeft, technicalRuns } from "~/lib/bidi";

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
            className="bg-gm-deep text-gm-ink rounded-md px-1.5 py-0.5 font-[family-name:var(--font-code)] text-[0.88em] [overflow-wrap:anywhere]">
            {text}
        </code>
    );
}

/** Takes `length` letters off the front, splitting the piece the cut falls into. */
function take(pieces: Piece[], length: number): Piece[] {
    const taken: Piece[] = [];
    let left = length;
    while (left > 0 && pieces.length > 0) {
        const { style, text } = pieces.shift()!;
        taken.push({ style, text: text.slice(0, left) });
        if (text.length > left) pieces.unshift({ style, text: text.slice(left) });
        left -= text.length;
    }
    return taken;
}

/**
 * The same in a right-to-left sentence, with every technical piece in an island of its own. Bold may
 * begin or end inside one: the letters of `**C**onnected` stay in one row.
 */
function showRightToLeft(pieces: readonly Piece[]): ReactNode[] {
    const shown: ReactNode[] = [];
    let words: Piece[] = [];
    const showWords = () => {
        for (const run of technicalRuns(words.map(piece => piece.text).join(""))) {
            const children = take(words, run.text.length).map(show);
            const key = shown.length;
            shown.push(
                run.technical ? (
                    <bdi key={key} dir="ltr">
                        {children}
                    </bdi>
                ) : (
                    <Fragment key={key}>{children}</Fragment>
                ),
            );
        }
        words = [];
    };
    for (const piece of pieces) {
        if (piece.style !== "code") {
            words.push(piece);
            continue;
        }
        showWords();
        shown.push(show(piece, shown.length));
    }
    showWords();
    return shown;
}

export function RichText({ text, className }: { text: string; className?: string }) {
    const { language } = useLanguage();
    const pieces = piecesOf(text);
    if (!isRightToLeft(language)) return <span className={className}>{pieces.map(show)}</span>;
    // A text without a Persian letter (an address range, a formula) reads left to right as a whole.
    if (!hasRightToLeft(text))
        return (
            <span className={className} dir="ltr">
                {pieces.map(show)}
            </span>
        );
    return <span className={className}>{showRightToLeft(pieces)}</span>;
}
