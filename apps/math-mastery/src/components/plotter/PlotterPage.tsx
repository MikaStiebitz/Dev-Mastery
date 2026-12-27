"use client";

import { localDecimal } from "@mastery/i18n/numbers";
import { Minus, Plus, RotateCcw, ZoomIn, ZoomOut } from "lucide-react";
import { useMemo, useState } from "react";

import { PageLayout } from "~/components/layout/PageLayout";
import { CalculatorPad } from "~/components/math/Calculator";
import { MathInput } from "~/components/math/MathInput";
import { graphPath, Plane, TONE_COLOR, type View } from "~/components/math/Plane";
import { useI18n } from "~/contexts/LanguageContext";
import type { Tone } from "~/content/types";
import { formatResult } from "~/lib/calculator";
import { evaluate, tryParse } from "~/lib/math/expr";

const TONES: readonly Tone[] = ["cyan", "lime", "coral", "grape"];
const START: View = [-8, 8, -6, 6];
const EXAMPLES = ["x^2 - 2x - 3", "sin(x)", "2^x", "1/x", "sqrt(x)", "ln(x)", "abs(x - 1)", "x^3 - 3x"];

/** Zooms a view about its centre: factor < 1 zooms in. */
export function zoom(view: View, factor: number): View {
    const [xmin, xmax, ymin, ymax] = view;
    const cx = (xmin + xmax) / 2;
    const cy = (ymin + ymax) / 2;
    const hx = ((xmax - xmin) / 2) * factor;
    const hy = ((ymax - ymin) / 2) * factor;
    return [cx - hx, cx + hx, cy - hy, cy + hy];
}

/** A function plotter: up to four graphs, zoom, a value table, and the calculator next to it. */
export function PlotterPage() {
    const { t, language } = useI18n();
    const [inputs, setInputs] = useState<string[]>(["x^2 - 2x - 3", "2x + 1"]);
    const [view, setView] = useState<View>(START);
    const nodes = useMemo(
        () => inputs.map(input => tryParse(input.replace(/^\s*[a-z]\(x\)\s*=|^\s*y\s*=/, ""))),
        [inputs],
    );
    const show = (value: number) => (Number.isFinite(value) ? localDecimal(formatResult(value), language) : "–");
    const step = (view[1] - view[0]) / 16;
    const xs = Array.from({ length: 9 }, (_, index) =>
        Number(((Math.round(view[0] / step) + index * 2 + 2) * step).toFixed(6)),
    );

    return (
        <PageLayout>
            <div className="container mx-auto flex flex-col gap-6 px-4 py-10">
                <header className="flex max-w-3xl flex-col gap-2">
                    <h1 className="font-display text-gm-ink text-3xl">{t("plotter.title")}</h1>
                    <p className="text-gm-ink-soft">{t("plotter.intro")}</p>
                </header>
                <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_22rem]">
                    <div className="flex min-w-0 flex-col gap-4">
                        <Plane view={view} label={t("plotter.title")} className="max-h-[75dvh]">
                            {nodes.map((node, index) =>
                                node ? (
                                    <path
                                        key={index}
                                        d={graphPath(node, view)}
                                        fill="none"
                                        stroke={TONE_COLOR[TONES[index]!]}
                                        strokeWidth={2.75}
                                        strokeLinejoin="round"
                                    />
                                ) : null,
                            )}
                        </Plane>
                        <div className="flex flex-wrap gap-2">
                            <button
                                type="button"
                                className="btn-arcade btn-arcade-night btn-arcade-sm"
                                onClick={() => setView(zoom(view, 0.5))}>
                                <ZoomIn className="h-4 w-4" aria-hidden="true" />
                                {t("plotter.zoomIn")}
                            </button>
                            <button
                                type="button"
                                className="btn-arcade btn-arcade-night btn-arcade-sm"
                                onClick={() => setView(zoom(view, 2))}>
                                <ZoomOut className="h-4 w-4" aria-hidden="true" />
                                {t("plotter.zoomOut")}
                            </button>
                            <button
                                type="button"
                                className="btn-arcade btn-arcade-night btn-arcade-sm"
                                onClick={() => setView(START)}>
                                <RotateCcw className="h-4 w-4" aria-hidden="true" />
                                {t("plotter.reset")}
                            </button>
                        </div>
                        <div className="flex flex-col gap-3">
                            {inputs.map((input, index) => (
                                <div key={index} className="flex items-start gap-2">
                                    <span
                                        aria-hidden="true"
                                        className="mt-3 h-3 w-6 shrink-0 rounded-full"
                                        style={{ background: TONE_COLOR[TONES[index]!] }}
                                    />
                                    <div className="min-w-0 flex-1">
                                        <MathInput
                                            value={input}
                                            onChange={value =>
                                                setInputs(inputs.map((old, at) => (at === index ? value : old)))
                                            }
                                            label={`$f_{${index + 1}}(x) =$`}
                                            ariaLabel={t("plotter.function", { n: index + 1 })}
                                            preview
                                            wide
                                        />
                                    </div>
                                    {inputs.length > 1 && (
                                        <button
                                            type="button"
                                            onClick={() => setInputs(inputs.filter((_, at) => at !== index))}
                                            aria-label={t("plotter.remove", { n: index + 1 })}
                                            className="text-gm-ink-dim hover:text-gm-coral focus-visible:outline-gm-cyan mt-2 rounded p-1.5 focus-visible:outline-2">
                                            <Minus className="h-4 w-4" aria-hidden="true" />
                                        </button>
                                    )}
                                </div>
                            ))}
                            {inputs.length < 4 && (
                                <button
                                    type="button"
                                    className="btn-arcade btn-arcade-night btn-arcade-sm self-start"
                                    onClick={() => setInputs([...inputs, ""])}>
                                    <Plus className="h-4 w-4" aria-hidden="true" />
                                    {t("plotter.add")}
                                </button>
                            )}
                            <div className="flex flex-wrap items-center gap-2 text-sm">
                                <span className="text-gm-ink-dim">{t("plotter.examples")}:</span>
                                {EXAMPLES.map(example => (
                                    <button
                                        key={example}
                                        type="button"
                                        onClick={() =>
                                            setInputs(
                                                inputs.length < 4
                                                    ? [...inputs.filter(Boolean), example]
                                                    : [...inputs.slice(0, 3), example],
                                            )
                                        }
                                        className="border-gm-line bg-gm-night text-gm-ink-soft hover:border-gm-cyan focus-visible:outline-gm-cyan rounded-full border-2 px-2.5 py-0.5 [font-family:var(--font-code)] text-xs focus-visible:outline-2">
                                        {example}
                                    </button>
                                ))}
                            </div>
                        </div>
                        <section aria-labelledby="table-heading">
                            <h2 id="table-heading" className="text-gm-ink mb-2 font-semibold">
                                {t("plotter.table")}
                            </h2>
                            {/* The box that scrolls runs left to right too: it starts at the names of the rows. */}
                            <div dir="ltr" className="overflow-x-auto">
                                <table className="border-gm-line border-collapse border-2 text-sm tabular-nums rtl:ml-auto">
                                    <thead>
                                        <tr>
                                            <th className="bg-gm-deep border-gm-line border px-3 py-1">x</th>
                                            {xs.map(x => (
                                                <th
                                                    key={x}
                                                    className="bg-gm-deep border-gm-line border px-3 py-1 font-normal">
                                                    {show(x)}
                                                </th>
                                            ))}
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {nodes.map((node, index) =>
                                            node ? (
                                                <tr key={index}>
                                                    <th
                                                        className="border-gm-line border px-3 py-1"
                                                        style={{ color: TONE_COLOR[TONES[index]!] }}>
                                                        f<sub>{index + 1}</sub>
                                                    </th>
                                                    {xs.map(x => (
                                                        <td
                                                            key={x}
                                                            className="text-gm-ink-soft border-gm-line border px-3 py-1 text-end">
                                                            {show(evaluate(node, { x }))}
                                                        </td>
                                                    ))}
                                                </tr>
                                            ) : null,
                                        )}
                                    </tbody>
                                </table>
                            </div>
                        </section>
                    </div>
                    <aside className="gm-panel h-fit rounded-[1rem] p-4" aria-label={t("calc.title")}>
                        <h2 className="font-display text-gm-ink mb-3 text-sm">{t("calc.title")}</h2>
                        <CalculatorPad />
                    </aside>
                </div>
            </div>
        </PageLayout>
    );
}
