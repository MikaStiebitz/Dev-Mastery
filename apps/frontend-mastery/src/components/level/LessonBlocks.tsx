import { localize } from "@mastery/i18n/text";

import type { LessonBlock } from "~/content/types";
import { RichText } from "~/components/RichText";
import { sampleParts } from "~/lib/sample";

/** The text above the editor: paragraphs, code samples and tips, in the learner's language. */
export function LessonBlocks({ blocks, language }: { blocks: readonly LessonBlock[]; language: string }) {
    return (
        <div className="grid gap-3">
            {blocks.map((block, index) => {
                if (block.kind === "p") {
                    return (
                        <p key={index} className="text-gm-ink-soft max-w-[68ch] leading-relaxed">
                            <RichText text={localize(block.text, language)} />
                        </p>
                    );
                }
                if (block.kind === "tip") {
                    return (
                        <p
                            key={index}
                            className="border-gm-gold-edge bg-gm-night text-gm-ink-soft max-w-[68ch] rounded-[0.7rem] border-2 border-dashed px-3 py-2 text-sm leading-relaxed">
                            <RichText text={localize(block.text, language)} />
                        </p>
                    );
                }
                return (
                    <figure key={index} className="min-w-0">
                        <pre
                            className={`gm-inset overflow-x-auto p-3 [font-family:var(--font-code)] text-sm leading-relaxed ${
                                // A Persian comment starts at its right end, out of sight in a line that scrolls.
                                block.words ? "rtl:whitespace-pre-wrap" : ""
                            }`}>
                            <code>
                                {sampleParts(block.code, block.words ?? [], language).map((part, at) =>
                                    part.words ? <bdi key={at}>{part.text}</bdi> : part.text,
                                )}
                            </code>
                        </pre>
                        {block.caption && (
                            <figcaption className="text-gm-ink-dim mt-1 text-xs">
                                {localize(block.caption, language)}
                            </figcaption>
                        )}
                    </figure>
                );
            })}
        </div>
    );
}
