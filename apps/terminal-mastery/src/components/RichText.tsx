import { Fragment } from "react";

/**
 * Level text with `code` chips and *emphasis*. Code is shown in the terminal's type, so a command in
 * a sentence looks like what you will type.
 */
export function RichText({ text }: { text: string }) {
    return (
        <>
            {text.split(/(`[^`]+`|\*[^*]+\*)/g).map((part, index) => {
                if (part.length > 1 && part.startsWith("`") && part.endsWith("`")) {
                    return (
                        <code
                            key={index}
                            className="bg-gm-deep text-gm-ink rounded-[0.5rem] [box-decoration-break:clone] px-1.5 py-0.5 [font-family:var(--font-code)] text-[0.875em] [overflow-wrap:anywhere]">
                            {part.slice(1, -1)}
                        </code>
                    );
                }
                if (part.length > 2 && part.startsWith("*") && part.endsWith("*")) {
                    return (
                        <em key={index} className="text-gm-ink">
                            {part.slice(1, -1)}
                        </em>
                    );
                }
                return <Fragment key={index}>{part}</Fragment>;
            })}
        </>
    );
}
