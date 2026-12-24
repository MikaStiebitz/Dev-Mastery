import type { ReactNode } from "react";

const UNIT = "(?:%|°|[µmkM]?Ω|[mk]?[VWN]|[mµ]?A|m?Ah|[µm]?s|[kcm]?m|k?g|[kM]?Hz|rad|rpm)(?![\\p{L}\\p{M}\\d])";
const NUMBER = "[−-]?\\d[\\d.,]*";
const PAIR = `\\(${NUMBER}[;,] ${NUMBER}\\)`;
const NAME = "(?<![\\p{L}\\p{M}\\d])[A-Za-zθα][a-z\\d]? = ";
const GLUED = new RegExp(`((?:${NAME})?${NUMBER} ${UNIT}|${NAME}${NUMBER}°?|(?:${NAME})?${PAIR})`, "gu");

/** Plain text in which the end of a line cannot part "7.2 V", "5 %", "(4, 3)" or "θ = 90°". */
export function GluedUnits({ text }: { text: string }) {
    return text.split(GLUED).map((part, index) =>
        index % 2 === 1 ? (
            <span key={index} className="whitespace-nowrap">
                {part}
            </span>
        ) : (
            part
        ),
    );
}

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
        if (index > last) parts.push(<GluedUnits key={key++} text={text.slice(last, index)} />);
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
                    <GluedUnits text={token.slice(2, -2)} />
                </strong>,
            );
        }
        last = index + token.length;
    }
    if (last < text.length) parts.push(<GluedUnits key={key++} text={text.slice(last)} />);
    return parts;
}

export function RichText({ text, className }: { text: string; className?: string }) {
    return <span className={className}>{renderInline(text)}</span>;
}
