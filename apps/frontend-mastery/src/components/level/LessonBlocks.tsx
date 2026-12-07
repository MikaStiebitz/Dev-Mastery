import type { LessonBlock } from "~/content/types";
import { RichText } from "~/components/RichText";

/** The text above the editor: paragraphs, code samples and tips, in the learner's language. */
export function LessonBlocks({
    blocks,
    pick,
}: {
    blocks: readonly LessonBlock[];
    pick: (text: { en: string; de: string }) => string;
}) {
    return (
        <div className="grid gap-3">
            {blocks.map((block, index) => {
                if (block.kind === "p") {
                    return (
                        <p key={index} className="text-gm-ink-soft max-w-[68ch] leading-relaxed">
                            <RichText text={pick(block.text)} />
                        </p>
                    );
                }
                if (block.kind === "tip") {
                    return (
                        <p
                            key={index}
                            className="border-gm-gold-edge bg-gm-night text-gm-ink-soft max-w-[68ch] rounded-[0.7rem] border-2 border-dashed px-3 py-2 text-sm leading-relaxed">
                            <RichText text={pick(block.text)} />
                        </p>
                    );
                }
                return (
                    <figure key={index} className="min-w-0">
                        <pre className="gm-inset overflow-x-auto p-3 [font-family:var(--font-code)] text-sm leading-relaxed">
                            <code>{block.code}</code>
                        </pre>
                        {block.caption && (
                            <figcaption className="text-gm-ink-dim mt-1 text-xs">{pick(block.caption)}</figcaption>
                        )}
                    </figure>
                );
            })}
        </div>
    );
}
