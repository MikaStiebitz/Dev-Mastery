"use client";

import { localDecimal } from "@mastery/i18n/numbers";
import { RotateCcw } from "lucide-react";
import { useMemo, useState, type KeyboardEvent, type PointerEvent } from "react";

import { geometry, Plane, TONE_COLOR } from "~/components/math/Plane";
import { Tex } from "~/components/math/Tex";
import { RichText } from "~/components/RichText";
import { useI18n } from "~/contexts/LanguageContext";
import { isLocalized, type Lab, type LabPoint, type LabScene, type Pt } from "~/content/types";
import { formatNumber } from "~/lib/check";

const EMPTY: LabScene = { items: [] };

function startPoints(lab: Lab): Record<string, Pt> {
    return Object.fromEntries((lab.points ?? []).map(point => [point.name, point.at]));
}

function startValues(lab: Lab): Record<string, number> {
    return Object.fromEntries((lab.sliders ?? []).map(slider => [slider.name, slider.value]));
}

/** The scene for a state. A scene that throws on an odd state draws nothing instead of breaking the page. */
export function sceneOf(lab: Lab, values: Readonly<Record<string, number>>, points: Readonly<Record<string, Pt>>) {
    try {
        return lab.scene(values, points);
    } catch {
        return EMPTY;
    }
}

function snapTo(value: number, snap: number, min: number, max: number): number {
    const snapped = Math.round(value / snap) * snap;
    return Number(Math.min(max, Math.max(min, snapped)).toFixed(6));
}

/**
 * An experiment in the plane: drag the marked points, move the sliders, and the figure and its live
 * values follow. Points also move with the arrow keys.
 */
export function LabView({ lab }: { lab: Lab }) {
    const { t, pick, language } = useI18n();
    const [values, setValues] = useState(() => startValues(lab));
    const [points, setPoints] = useState(() => startPoints(lab));
    const [dragging, setDragging] = useState<string | null>(null);
    const scene = useMemo(() => sceneOf(lab, values, points), [lab, values, points]);
    const { toPx, fromPx } = geometry(lab.view);
    const [xmin, xmax, ymin, ymax] = lab.view;
    const local = (value: number) => localDecimal(formatNumber(value), language);

    const place = (point: LabPoint, x: number, y: number) => {
        const snap = point.snap ?? 1;
        const current = points[point.name] ?? point.at;
        const next: Pt = [
            point.axis === "y" ? current[0] : snapTo(x, snap, xmin, xmax),
            point.axis === "x" ? current[1] : snapTo(y, snap, ymin, ymax),
        ];
        if (next[0] !== current[0] || next[1] !== current[1]) setPoints({ ...points, [point.name]: next });
    };

    const drag = (point: LabPoint, event: PointerEvent<SVGGElement>) => {
        const svg = event.currentTarget.ownerSVGElement;
        const matrix = svg?.getScreenCTM();
        if (!svg || !matrix) return;
        const at = svg.createSVGPoint();
        at.x = event.clientX;
        at.y = event.clientY;
        const inside = at.matrixTransform(matrix.inverse());
        place(point, ...fromPx(inside.x, inside.y));
    };

    const nudge = (point: LabPoint, event: KeyboardEvent<SVGGElement>) => {
        const step = point.snap ?? 1;
        const [x, y] = points[point.name] ?? point.at;
        const move: Record<string, Pt> = {
            ArrowLeft: [x - step, y],
            ArrowRight: [x + step, y],
            ArrowUp: [x, y + step],
            ArrowDown: [x, y - step],
        };
        const target = move[event.key];
        if (!target) return;
        event.preventDefault();
        place(point, ...target);
    };

    const moved =
        (lab.points ?? []).some(point => {
            const at = points[point.name];
            return at && (at[0] !== point.at[0] || at[1] !== point.at[1]);
        }) || (lab.sliders ?? []).some(slider => values[slider.name] !== slider.value);

    return (
        <figure className="border-gm-grape-edge bg-gm-night/60 mx-auto flex w-full max-w-2xl flex-col gap-3 rounded-[1rem] border-2 p-3 sm:p-4">
            <div className="flex items-start justify-between gap-3">
                <figcaption className="text-gm-ink-soft text-sm leading-relaxed">
                    <RichText text={pick(lab.caption)} />
                </figcaption>
                <button
                    type="button"
                    disabled={!moved}
                    onClick={() => {
                        setValues(startValues(lab));
                        setPoints(startPoints(lab));
                    }}
                    aria-label={t("lab.reset")}
                    title={t("lab.reset")}
                    className="border-gm-line text-gm-ink-soft hover:text-gm-ink focus-visible:outline-gm-cyan shrink-0 rounded-full border-2 p-1.5 transition-opacity duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 disabled:opacity-30">
                    <RotateCcw className="h-4 w-4" aria-hidden="true" />
                </button>
            </div>

            <Plane
                view={lab.view}
                grid={lab.grid}
                axes={lab.axes}
                items={scene.items}
                label={pick(lab.caption)}
                className="max-h-[min(62dvh,30rem)]">
                {(lab.points ?? []).map(point => {
                    const at = points[point.name] ?? point.at;
                    const [px, py] = toPx(at[0], at[1]);
                    const color = TONE_COLOR[point.tone ?? "gold"];
                    const active = dragging === point.name;
                    const name = pick(point.label ?? point.name);
                    return (
                        <g
                            key={point.name}
                            role="slider"
                            tabIndex={0}
                            aria-label={t("lab.point", { name })}
                            aria-valuetext={`(${local(at[0])} | ${local(at[1])})`}
                            aria-valuenow={point.axis === "y" ? at[1] : at[0]}
                            className="lab-handle cursor-grab focus:outline-none active:cursor-grabbing"
                            style={{ touchAction: "none" }}
                            onPointerDown={event => {
                                event.currentTarget.setPointerCapture(event.pointerId);
                                setDragging(point.name);
                                drag(point, event);
                            }}
                            onPointerMove={event => {
                                if (active) drag(point, event);
                            }}
                            onPointerUp={() => setDragging(null)}
                            onPointerCancel={() => setDragging(null)}
                            onKeyDown={event => nudge(point, event)}>
                            <circle cx={px} cy={py} r={24} fill="transparent" />
                            <circle
                                cx={px}
                                cy={py}
                                r={active ? 15 : 12}
                                fill={color}
                                fillOpacity={0.25}
                                className="lab-halo"
                            />
                            <circle
                                cx={px}
                                cy={py}
                                r={7.5}
                                fill={color}
                                stroke="var(--color-gm-void)"
                                strokeWidth={2}
                            />
                            {name && (
                                <text x={px + 13} y={py - 12} className="plane-label" fill={color}>
                                    {name}
                                </text>
                            )}
                        </g>
                    );
                })}
            </Plane>

            {(lab.points?.length ?? 0) > 0 && <p className="text-gm-ink-dim text-xs">{t("lab.dragHint")}</p>}

            {lab.sliders && lab.sliders.length > 0 && (
                <div className="grid gap-3 sm:grid-cols-2">
                    {lab.sliders.map(slider => {
                        const value = values[slider.name] ?? slider.value;
                        const name = slider.label
                            ? isLocalized(slider.label)
                                ? pick(slider.label)
                                : slider.label
                            : `$${slider.name}$`;
                        return (
                            <label key={slider.name} className="flex flex-col gap-1">
                                <span className="text-gm-ink-soft flex items-center justify-between gap-3 text-sm font-semibold">
                                    <span>
                                        <RichText text={name} />
                                    </span>
                                    <span dir="ltr" className="text-gm-ink tabular-nums">
                                        {local(value)}
                                    </span>
                                </span>
                                <input
                                    type="range"
                                    dir="ltr"
                                    min={slider.min}
                                    max={slider.max}
                                    step={slider.step}
                                    value={value}
                                    aria-valuetext={local(value)}
                                    onChange={event =>
                                        setValues({
                                            ...values,
                                            [slider.name]: Number(Number(event.target.value).toFixed(6)),
                                        })
                                    }
                                    className="accent-gm-cyan h-6 w-full"
                                />
                            </label>
                        );
                    })}
                </div>
            )}

            {scene.readouts && scene.readouts.length > 0 && (
                <dl className="flex flex-wrap gap-2" aria-live="polite">
                    {scene.readouts.map((readout, index) => (
                        <div
                            key={index}
                            className="border-gm-line bg-gm-void flex items-baseline gap-2 rounded-[0.7rem] border-2 px-3 py-1.5">
                            <dt className="text-gm-ink-dim text-xs font-semibold">
                                <RichText text={isLocalized(readout.label) ? pick(readout.label) : readout.label} />
                            </dt>
                            <dd style={{ color: TONE_COLOR[readout.tone ?? "ink"] }} className="text-sm font-semibold">
                                <Tex tex={readout.tex} />
                            </dd>
                        </div>
                    ))}
                </dl>
            )}

            {scene.note && (
                <p className="text-gm-cyan text-sm font-semibold" aria-live="polite">
                    <RichText text={pick(scene.note)} />
                </p>
            )}
        </figure>
    );
}
