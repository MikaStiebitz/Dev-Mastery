import { Fragment } from "react";

/** Up to here a piece of code stays on one line: "Hello," with "Ana!" below reads like two things. */
const SHORT = 12;
/** Up to here a word surely fits on a line of a small phone. */
const UNBROKEN = 20;

/** Code whose options stay whole: a line may end after a hyphen, and "-" with an "l" below is not `-l` any more. */
export function wholeOptions(code: string) {
    return code.split(/(\S*-\S*)/).map((word, index) =>
        index % 2 === 1 && word.length <= UNBROKEN ? (
            <span key={index} className="whitespace-nowrap">
                {word}
            </span>
        ) : (
            word
        ),
    );
}

/**
 * Level text with `code` chips and *emphasis*. Code is shown in the terminal's type, so a command in
 * a sentence looks like what you will type.
 */
export function RichText({ text }: { text: string }) {
    return (
        <>
            {text.split(/(`[^`]+`|\*[^*]+\*)/g).map((part, index) => {
                if (part.length > 1 && part.startsWith("`") && part.endsWith("`")) {
                    const code = part.slice(1, -1);
                    const short = code.length <= SHORT;
                    return (
                        <code
                            key={index}
                            className={`bg-gm-deep text-gm-ink rounded-[0.5rem] [box-decoration-break:clone] px-1.5 py-0.5 [font-family:var(--font-code)] text-[0.875em] ${short ? "whitespace-nowrap" : "[overflow-wrap:anywhere]"}`}>
                            {short ? code : wholeOptions(code)}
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
