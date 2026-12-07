import type { ReactNode } from "react";

/**
 * The inline markup of lesson text: `code` and **bold**, nothing else. Text comes from this
 * repository, so there is no HTML to escape; the markup stays this small so it cannot go wrong.
 */
export function RichText({ text }: { text: string }): ReactNode {
    const parts = text.split(/(`[^`]+`|\*\*[^*]+\*\*)/g);
    return parts.map((part, index) => {
        if (part.startsWith("`") && part.endsWith("`") && part.length > 2) {
            return (
                <code
                    key={index}
                    className="bg-gm-deep text-gm-cyan rounded-md px-1.5 py-0.5 [font-family:var(--font-code)] text-[0.9em]">
                    {part.slice(1, -1)}
                </code>
            );
        }
        if (part.startsWith("**") && part.endsWith("**") && part.length > 4) {
            return (
                <strong key={index} className="text-gm-ink font-bold">
                    {part.slice(2, -2)}
                </strong>
            );
        }
        return part;
    });
}
