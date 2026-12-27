import { Fragment } from "react";

import { isolateRuns } from "@mastery/i18n/bidi";
import { rightToLeftComment } from "~/lib/comment";

/**
 * Level text: paragraphs separated by a blank line, `inline code`, **bold**, *emphasis*, "- " bullet
 * lists and fenced ```python blocks. Code shows as a chip (or a block) in the editor's type, so what
 * the text says looks like what you will type. No HTML is ever taken from the text.
 */

type Block = { kind: "paragraph"; text: string } | { kind: "list"; items: string[] } | { kind: "code"; code: string };

export function parseBlocks(text: string): Block[] {
    const blocks: Block[] = [];
    const lines = text.replace(/\r\n?/g, "\n").split("\n");
    let paragraph: string[] = [];
    let list: string[] = [];

    const flush = () => {
        if (paragraph.length > 0) blocks.push({ kind: "paragraph", text: paragraph.join(" ") });
        if (list.length > 0) blocks.push({ kind: "list", items: list });
        paragraph = [];
        list = [];
    };

    for (let index = 0; index < lines.length; index += 1) {
        const line = lines[index]!;
        if (line.startsWith("```")) {
            flush();
            const code: string[] = [];
            index += 1;
            while (index < lines.length && !lines[index]!.startsWith("```")) {
                code.push(lines[index]!);
                index += 1;
            }
            blocks.push({ kind: "code", code: code.join("\n") });
        } else if (line.trim() === "") {
            flush();
        } else if (line.startsWith("- ")) {
            if (paragraph.length > 0) flush();
            list.push(line.slice(2));
        } else {
            if (list.length > 0) flush();
            paragraph.push(line.trim());
        }
    }
    flush();
    return blocks;
}

export function Inline({ text }: { text: string }) {
    return (
        <>
            {text.split(/(`[^`]+`|\*\*[^*]+\*\*|\*[^\s*`][^*`]*\*)/g).map((part, index) => {
                if (part.length > 1 && part.startsWith("`") && part.endsWith("`")) {
                    return (
                        <code
                            key={index}
                            className="bg-gm-deep text-gm-ink rounded-[0.5rem] [box-decoration-break:clone] px-1.5 py-0.5 [font-family:var(--font-code)] text-[0.875em] [overflow-wrap:anywhere]">
                            {part.slice(1, -1)}
                        </code>
                    );
                }
                if (part.length > 4 && part.startsWith("**") && part.endsWith("**")) {
                    return (
                        <strong key={index} className="text-gm-ink font-semibold">
                            <Inline text={part.slice(2, -2)} />
                        </strong>
                    );
                }
                if (index % 2 === 1) {
                    // Persian letters are not slanted: there the colour alone marks the word.
                    return (
                        <em key={index} className="text-gm-ink rtl:not-italic">
                            {part.slice(1, -1)}
                        </em>
                    );
                }
                return <Fragment key={index}>{part}</Fragment>;
            })}
        </>
    );
}

/** The lines of a code block. The words of a Persian comment run from right to left, the code does not. */
function CodeLines({ code }: { code: string }) {
    return code.split("\n").map((line, index) => {
        const words = rightToLeftComment(line);
        return (
            <Fragment key={index}>
                {index > 0 && "\n"}
                {words === null ? (
                    line
                ) : (
                    <>
                        {line.slice(0, words)}
                        <bdi dir="rtl">{isolateRuns(line.slice(words), "fa")}</bdi>
                    </>
                )}
            </Fragment>
        );
    });
}

export function RichText({ text, className = "" }: { text: string; className?: string }) {
    return (
        <div className={`grid gap-3 ${className}`}>
            {parseBlocks(text).map((block, index) => {
                switch (block.kind) {
                    case "paragraph":
                        return (
                            <p key={index}>
                                <Inline text={block.text} />
                            </p>
                        );
                    case "list":
                        return (
                            <ul key={index} className="grid list-disc gap-1 ps-5">
                                {block.items.map((item, itemIndex) => (
                                    <li key={itemIndex}>
                                        <Inline text={item} />
                                    </li>
                                ))}
                            </ul>
                        );
                    case "code":
                        return (
                            <pre
                                key={index}
                                tabIndex={0}
                                className="bg-gm-void border-gm-line text-gm-ink overflow-x-auto rounded-[0.6rem] border-2 px-3 py-2 [font-family:var(--font-code)] text-[0.8125rem] leading-relaxed">
                                <code>
                                    <CodeLines code={block.code} />
                                </code>
                            </pre>
                        );
                }
            })}
        </div>
    );
}
