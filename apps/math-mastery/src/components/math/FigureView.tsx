"use client";

import { useState } from "react";

import { RichText } from "~/components/RichText";
import { SliderGraph } from "~/components/tasks/TaskWidget";
import { useI18n } from "~/contexts/LanguageContext";
import type { Figure, LessonBlock } from "~/content/types";

import { Plane } from "./Plane";

/** A static figure with its caption. */
export function FigureView({ figure, caption }: { figure: Figure; caption?: string }) {
    const { t, pick } = useI18n();
    const label = figure.alt ? pick(figure.alt) : (caption ?? t("figure.label"));
    return (
        <figure className="mx-auto flex w-full max-w-xl flex-col gap-2">
            <Plane
                view={figure.view}
                grid={figure.grid}
                axes={figure.axes}
                items={figure.items}
                label={label}
                className="max-h-[min(60dvh,30rem)]"
            />
            {caption && (
                <figcaption className="text-gm-ink-dim text-center text-sm">
                    <RichText text={caption} />
                </figcaption>
            )}
        </figure>
    );
}

/** A lesson's interactive graph: move the sliders and watch the curve. */
export function ExploreView({ block }: { block: Extract<LessonBlock, { type: "explore" }> }) {
    const { t, pick } = useI18n();
    const [values, setValues] = useState<Record<string, number>>(() =>
        Object.fromEntries(block.sliders.map(slider => [slider.name, slider.value])),
    );
    return (
        <figure className="border-gm-grape-edge bg-gm-night/60 mx-auto flex w-full max-w-xl flex-col gap-2 rounded-[1rem] border-2 p-3">
            <p className="text-gm-grape-hi text-xs font-bold tracking-wide uppercase">{t("lesson.explore")}</p>
            <SliderGraph
                expr={block.expr}
                sliders={block.sliders}
                values={values}
                onChange={setValues}
                view={block.view}
                items={block.items}
                label={block.caption ? pick(block.caption) : t("figure.label")}
            />
            {block.caption && (
                <figcaption className="text-gm-ink-dim text-center text-sm">
                    <RichText text={pick(block.caption)} />
                </figcaption>
            )}
        </figure>
    );
}
