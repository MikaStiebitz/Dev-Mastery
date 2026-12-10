import type { ReactNode } from "react";

import { Tex } from "~/components/math/Tex";

/**
 * The inline markup of lesson text: $math$ (KaTeX), **bold** and `code`. Text comes from this
 * repository, so there is nothing to escape; a literal dollar sign is written \$.
 */
export function RichText({ text }: { text: string }): ReactNode {
    const parts = text.split(/((?<!\\)\$[^$]+?(?<!\\)\$|\*\*[^*]+\*\*|`[^`]+`)/g);
    return parts.map((part, index) => {
        if (part.length > 2 && part.startsWith("$") && part.endsWith("$")) {
            return <Tex key={index} tex={part.slice(1, -1)} />;
        }
        if (part.startsWith("**") && part.endsWith("**") && part.length > 4) {
            return (
                <strong key={index} className="text-gm-ink font-bold">
                    <RichText text={part.slice(2, -2)} />
                </strong>
            );
        }
        if (part.startsWith("`") && part.endsWith("`") && part.length > 2) {
            return (
                <code
                    key={index}
                    className="bg-gm-deep text-gm-cyan rounded-md px-1.5 py-0.5 [font-family:var(--font-code)] text-[0.9em]">
                    {part.slice(1, -1)}
                </code>
            );
        }
        return part.replaceAll("\\$", "$");
    });
}
