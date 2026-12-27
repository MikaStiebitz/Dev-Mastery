import type { ReactNode } from "react";

/**
 * The inline markup of lesson text: `code`, **bold** (which may hold `code`) and *emphasis*, nothing
 * else. Text comes from this repository, so there is no HTML to escape; the markup stays this small
 * so it cannot go wrong.
 */
export function RichText({ text }: { text: string }): ReactNode {
    const parts = text.split(/(`[^`]+`|\*\*[^*]+\*\*|\*[^*\s](?:[^*]*[^*\s])?\*)/g);
    return parts.map((part, index) => {
        // Only the odd parts are marks; what stands between them is plain text.
        if (index % 2 === 0) return part;
        if (part.startsWith("`")) {
            return (
                <code
                    key={index}
                    className="bg-gm-deep text-gm-cyan rounded-md px-1.5 py-0.5 [font-family:var(--font-code)] text-[0.9em]">
                    {part.slice(1, -1)}
                </code>
            );
        }
        if (part.startsWith("**")) {
            return (
                <strong key={index} className="text-gm-ink font-bold">
                    <RichText text={part.slice(2, -2)} />
                </strong>
            );
        }
        // Persian letters are not slanted: there the colour alone marks the word.
        return (
            <em key={index} className="text-gm-ink rtl:not-italic">
                {part.slice(1, -1)}
            </em>
        );
    });
}
