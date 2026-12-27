"use client";

import {
    BookOpenText,
    CircleCheck,
    FlaskConical,
    Footprints,
    Lightbulb,
    ListChecks,
    TriangleAlert,
    X,
    type LucideIcon,
} from "lucide-react";
import type { ReactNode } from "react";

import { ExploreView, FigureView } from "~/components/math/FigureView";
import { Tex } from "~/components/math/Tex";
import { RichText } from "~/components/RichText";
import { useI18n } from "~/contexts/LanguageContext";
import { isLocalized, type Guide, type LessonBlock, type Level } from "~/content/types";

import { QuickCheckView, SimView, StepExample } from "./Interactive";
import { LabView } from "./LabView";

/** The blocks of a lesson, in order. */
export function LessonBlocks({ blocks }: { blocks: readonly LessonBlock[] }) {
    const { pick } = useI18n();
    return (
        <div className="flex flex-col gap-5">
            {blocks.map((block, index) => {
                switch (block.type) {
                    case "text":
                        return (
                            <p key={index} className="text-gm-ink-soft text-[1.05rem] leading-relaxed">
                                <RichText text={pick(block.text)} />
                            </p>
                        );
                    case "math":
                        return (
                            <figure
                                key={index}
                                className="bg-gm-night/70 border-gm-line flex flex-col gap-1 overflow-x-auto rounded-[0.85rem] border-2 px-4 py-3">
                                {(typeof block.tex === "string" ? [block.tex] : block.tex).map((line, lineIndex) => (
                                    <Tex key={lineIndex} tex={line} display className="text-gm-ink" />
                                ))}
                                {block.caption && (
                                    <figcaption className="text-gm-ink-dim text-center text-sm">
                                        <RichText text={pick(block.caption)} />
                                    </figcaption>
                                )}
                            </figure>
                        );
                    case "note":
                        return (
                            <p
                                key={index}
                                className={`rounded-[0.85rem] border-2 p-3 text-sm leading-relaxed ${
                                    block.tone === "warn"
                                        ? "border-gm-coral-edge bg-gm-coral/10"
                                        : "border-gm-gold-edge bg-gm-gold/10"
                                } text-gm-ink-soft`}>
                                <RichText text={pick(block.text)} />
                            </p>
                        );
                    case "example":
                        return <StepExample key={index} example={block} />;
                    case "figure":
                        return (
                            <FigureView
                                key={index}
                                figure={block.figure}
                                caption={block.caption ? pick(block.caption) : undefined}
                            />
                        );
                    case "explore":
                        return <ExploreView key={index} block={block} />;
                    case "lab":
                        return <LabView key={index} lab={block.lab} />;
                    case "sim":
                        return <SimView key={index} sim={block.sim} />;
                    case "check":
                        return <QuickCheckView key={index} check={block.check} />;
                    case "table": {
                        // A table headed by formulas is maths and keeps its order, also where it scrolls; one headed by
                        // words follows the page.
                        const dir = block.ltr || !block.head.some(isLocalized) ? "ltr" : undefined;
                        return (
                            <figure key={index}>
                                <div dir={dir} className="overflow-x-auto">
                                    <table
                                        dir={dir}
                                        className="border-gm-line mx-auto border-collapse border-2 text-sm">
                                        <thead>
                                            <tr>
                                                {block.head.map((cell, cellIndex) => (
                                                    <th
                                                        key={cellIndex}
                                                        className="bg-gm-deep text-gm-ink border-gm-line border px-2 py-1.5 font-semibold sm:px-3">
                                                        <RichText text={pick(cell)} />
                                                    </th>
                                                ))}
                                            </tr>
                                        </thead>
                                        <tbody>
                                            {block.rows.map((row, rowIndex) => (
                                                <tr key={rowIndex}>
                                                    {row.map((cell, cellIndex) => (
                                                        <td
                                                            key={cellIndex}
                                                            className="text-gm-ink-soft border-gm-line border px-2 py-1.5 text-center sm:px-3">
                                                            <RichText text={pick(cell)} />
                                                        </td>
                                                    ))}
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                </div>
                                {block.caption && (
                                    <figcaption className="text-gm-ink-dim mt-1 text-center text-sm">
                                        <RichText text={pick(block.caption)} />
                                    </figcaption>
                                )}
                            </figure>
                        );
                    }
                }
            })}
        </div>
    );
}

/** The few sentences of a level to remember; also shown beside the tasks. */
export function Recap({ guide }: { guide: Guide }) {
    const { pick } = useI18n();
    return (
        <ul className="border-gm-lime-edge bg-gm-lime/10 flex flex-col gap-2.5 rounded-[0.85rem] border-2 p-4">
            {guide.recap.map((line, index) => (
                <li key={index} className="flex gap-3">
                    <CircleCheck className="text-gm-lime mt-1 h-4 w-4 shrink-0" aria-hidden="true" />
                    <span className="text-gm-ink-soft text-[0.98rem] leading-relaxed">
                        <RichText text={pick(line)} />
                    </span>
                </li>
            ))}
        </ul>
    );
}

type SectionId = "idea" | "rules" | "examples" | "try" | "mistakes" | "checks" | "recap";

const SECTION_ICON: Record<SectionId, LucideIcon> = {
    idea: Lightbulb,
    rules: BookOpenText,
    examples: Footprints,
    try: FlaskConical,
    mistakes: TriangleAlert,
    checks: ListChecks,
    recap: CircleCheck,
};

/**
 * A lesson in the same order every time, so it reads like a path: the idea in plain words, the rules,
 * an example to step through, something to try, the usual mistakes, a few questions, what to keep.
 * A row of links on top jumps to each part.
 */
export function LessonView({ level }: { level: Level }) {
    const { t, pick, count } = useI18n();
    const guide = level.guide;

    const sections: { id: SectionId; body: ReactNode }[] = [];
    if (guide) {
        sections.push({
            id: "idea",
            body: (
                <p className="text-gm-ink text-[1.08rem] leading-relaxed">
                    <RichText text={pick(guide.idea)} />
                </p>
            ),
        });
    }
    if (level.lesson.length > 0) sections.push({ id: "rules", body: <LessonBlocks blocks={level.lesson} /> });
    if (guide?.examples?.length) {
        sections.push({
            id: "examples",
            body: (
                <div className="flex flex-col gap-4">
                    {guide.examples.map((example, index) => (
                        <StepExample key={index} example={example} />
                    ))}
                </div>
            ),
        });
    }
    if (guide?.lab || guide?.sim) {
        sections.push({
            id: "try",
            body: (
                <div className="flex flex-col gap-4">
                    {guide.lab && <LabView lab={guide.lab} />}
                    {guide.sim && <SimView sim={guide.sim} />}
                </div>
            ),
        });
    }
    if (guide?.mistakes.length) {
        sections.push({
            id: "mistakes",
            body: (
                <ul className="flex flex-col gap-2.5">
                    {guide.mistakes.map((mistake, index) => (
                        <li
                            key={index}
                            className="border-gm-coral-edge bg-gm-coral/10 flex gap-3 rounded-[0.85rem] border-2 p-3">
                            <X className="text-gm-coral mt-1 h-4 w-4 shrink-0" aria-hidden="true" />
                            <span className="text-gm-ink-soft text-[0.95rem] leading-relaxed">
                                <RichText text={pick(mistake)} />
                            </span>
                        </li>
                    ))}
                </ul>
            ),
        });
    }
    if (guide?.checks.length) {
        sections.push({
            id: "checks",
            body: (
                <div className="flex flex-col gap-4">
                    {guide.checks.map((check, index) => (
                        <QuickCheckView
                            key={index}
                            check={check}
                            number={guide.checks.length > 1 ? index + 1 : undefined}
                        />
                    ))}
                </div>
            ),
        });
    }
    if (guide?.recap.length) sections.push({ id: "recap", body: <Recap guide={guide} /> });

    return (
        <div className="flex flex-col gap-8">
            {sections.length > 2 && (
                <nav
                    aria-label={t("lesson.outline")}
                    className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1 sm:flex-wrap sm:overflow-visible">
                    {sections.map(({ id }, index) => {
                        const Icon = SECTION_ICON[id];
                        return (
                            <a
                                key={id}
                                href={`#${id}`}
                                className="border-gm-line bg-gm-night text-gm-ink-soft hover:border-gm-cyan hover:text-gm-ink focus-visible:outline-gm-cyan inline-flex shrink-0 items-center gap-1.5 rounded-full border-2 px-3 py-1.5 text-sm font-semibold transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2">
                                <span className="text-gm-ink-dim text-xs tabular-nums">{count(index + 1)}</span>
                                <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                                {t(`lesson.section.${id}`)}
                            </a>
                        );
                    })}
                </nav>
            )}
            {sections.map(({ id, body }) => {
                const Icon = SECTION_ICON[id];
                return (
                    <section key={id} id={id} aria-labelledby={`${id}-heading`} className="scroll-mt-28">
                        <h2
                            id={`${id}-heading`}
                            className="text-gm-cyan border-gm-line mb-4 flex items-center gap-2 border-b-2 pb-2 text-sm font-bold tracking-wide uppercase">
                            <Icon className="h-4 w-4" aria-hidden="true" />
                            {t(`lesson.section.${id}`)}
                        </h2>
                        {body}
                    </section>
                );
            })}
        </div>
    );
}
