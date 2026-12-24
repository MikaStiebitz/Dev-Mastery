"use client";

import { withoutMarks } from "@mastery/i18n/bidi";
import { useId, useMemo, useRef, type PointerEvent, type ReactNode } from "react";

import { useI18n } from "~/contexts/LanguageContext";
import type { FigureItem, Pt, Text, Tone } from "~/content/types";
import { evaluate, localNumbers, tryParse, type Node } from "~/lib/math/expr";
import { plainTex } from "~/lib/plainTex";

/**
 * The coordinate plane every figure, graph task and the plotter draw on: an SVG with one unit the
 * same length on both axes, a grid, numbered axes and the figure items on top. Optionally clickable:
 * a click reports the grid point under the pointer (snapped).
 */

export type View = readonly [number, number, number, number];

const WIDTH = 600;
/**
 * Height over width. Inside these bounds one unit is equally long on both axes; a flatter or
 * taller view (a probability chart, a graph with large values) is squeezed into them instead.
 */
const MIN_RATIO = 0.4;
const MAX_RATIO = 1.25;

export const TONE_COLOR: Record<Tone, string> = {
    cyan: "var(--color-gm-cyan)",
    lime: "var(--color-gm-lime)",
    gold: "var(--color-gm-gold)",
    coral: "var(--color-gm-coral)",
    grape: "var(--color-gm-grape-hi)",
    ink: "var(--color-gm-ink)",
};

/** A step for the axis numbers so that about 10 fit: 1, 2, 5, 10, 0.5 … */
export function labelStep(span: number): number {
    const raw = span / 10;
    const power = 10 ** Math.floor(Math.log10(raw));
    for (const factor of [1, 2, 5, 10]) if (raw <= factor * power) return factor * power;
    return 10 * power;
}

function niceNumber(value: number, language: string): string {
    return localNumbers(String(Number(value.toFixed(6))), language);
}

export interface PlaneGeometry {
    width: number;
    height: number;
    /** Whether one unit is the same length on both axes. */
    equal: boolean;
    toPx: (x: number, y: number) => [number, number];
    fromPx: (px: number, py: number) => [number, number];
}

export function geometry(view: View): PlaneGeometry {
    const [xmin, xmax, ymin, ymax] = view;
    const natural = (ymax - ymin) / (xmax - xmin);
    const ratio = Math.min(MAX_RATIO, Math.max(MIN_RATIO, natural));
    const height = Math.round(WIDTH * ratio);
    return {
        width: WIDTH,
        height,
        equal: ratio === natural,
        toPx: (x, y) => [((x - xmin) / (xmax - xmin)) * WIDTH, ((ymax - y) / (ymax - ymin)) * height],
        fromPx: (px, py) => [xmin + (px / WIDTH) * (xmax - xmin), ymax - (py / height) * (ymax - ymin)],
    };
}

/** The SVG path of y = f(x) across the view, broken where f is undefined or jumps (asymptotes). */
export function graphPath(
    f: Node | ((x: number) => number),
    view: View,
    vars: Readonly<Record<string, number>> = {},
    domain?: readonly [number, number],
): string {
    const [xmin, xmax, ymin, ymax] = view;
    const { toPx } = geometry(view);
    const from = Math.max(xmin, domain?.[0] ?? xmin);
    const to = Math.min(xmax, domain?.[1] ?? xmax);
    const steps = 480;
    const span = ymax - ymin;
    const at = typeof f === "function" ? f : (x: number) => evaluate(f, { ...vars, x });
    let path = "";
    let previous: number | null = null;
    for (let index = 0; index <= steps; index += 1) {
        const x = from + ((to - from) * index) / steps;
        const y = at(x);
        if (!Number.isFinite(y) || Math.abs(y) > 1e6) {
            previous = null;
            continue;
        }
        const clamped = Math.max(ymin - span, Math.min(ymax + span, y));
        const [px, py] = toPx(x, clamped);
        const jump = previous !== null && Math.abs(y - previous) > span * 1.5;
        path += `${previous === null || jump ? "M" : "L"}${px.toFixed(1)},${py.toFixed(1)}`;
        previous = y;
    }
    return path;
}

/** Left, top, right, bottom in pixels. */
type Box = readonly [number, number, number, number];

const overlap = (a: Box, b: Box): boolean => a[0] < b[2] && b[0] < a[2] && a[1] < b[3] && b[1] < a[3];

/** The room a letter takes on a phone, where it is largest: of a curve's name and of a point's name. */
const CURVE_LETTER = { width: 13.5, height: 26 };
const POINT_LETTER = { width: 11, height: 23 };
/** The same for a sign of an axis number. */
const TICK_LETTER = 11;

/** Where a centred text has to stand so that the edge of the picture cuts nothing off. */
function inside(x: number, text: string, letter: number): number {
    const half = (withoutMarks(text).length * letter) / 2 + 3;
    return Math.min(Math.max(x, half), WIDTH - half);
}

export interface CurveLabel {
    /** Which item it names. */
    index: number;
    text: string;
    /** The middle of the text, in pixels. */
    x: number;
    y: number;
}

/**
 * Where the names of the curves stand: beside their curve, as far right as there is room, inside the
 * picture and clear of every curve, point and other name, and of the numbers on the axes.
 */
export function placeCurveLabels(
    items: readonly FigureItem[],
    view: View,
    written: (text: Text) => string,
): CurveLabel[] {
    const { width, height, toPx } = geometry(view);
    const steps = 240;
    /** Server and browser may differ in the last digit of a sine or a power; the page must not. */
    const round = (value: number) => Math.round(value * 10) / 10;
    const taken: Box[] = [];
    const curves: { index: number; text: string; points: [number, number][] }[] = [];
    items.forEach((item, index) => {
        if (item.kind === "point") {
            const [x, y] = toPx(...item.at);
            const wide = item.label ? written(item.label).length * POINT_LETTER.width : 0;
            taken.push([x - 8, y - 8, x + 8, y + 8]);
            if (wide) taken.push([x + 9, y - 9 - POINT_LETTER.height, x + 9 + wide, y - 4]);
        }
        if (item.kind === "text") {
            const [x, y] = toPx(...item.at);
            const half = (written(item.text).length * POINT_LETTER.width) / 2;
            taken.push([x - half, y - POINT_LETTER.height, x + half, y + 5]);
        }
        const node = item.kind === "fn" ? tryParse(item.expr) : null;
        if (item.kind !== "fn" || !node) return;
        const from = Math.max(view[0], item.domain?.[0] ?? view[0]);
        const to = Math.min(view[1], item.domain?.[1] ?? view[1]);
        const points = Array.from({ length: steps + 1 }, (_, step): [number, number] => {
            const x = from + ((to - from) * step) / steps;
            const [px, py] = toPx(x, evaluate(node, { x }));
            return [round(px), round(py)];
        });
        points.forEach(([x, y], step) => {
            const [nextX, nextY] = points[step + 1] ?? [x, y];
            if (Number.isFinite(y + nextY)) taken.push([x, Math.min(y, nextY), nextX, Math.max(y, nextY)]);
        });
        if (item.label) curves.push({ index, text: written(item.label), points });
    });

    const [originX, originY] = toPx(0, 0);
    const axisX = Math.min(Math.max(originY, 0), height);
    const axisY = Math.min(Math.max(originX, 0), width);
    /** The axes with their numbers, and their names at the ends. */
    const scales: readonly Box[] = [
        [0, axisX - 2, width, axisX + 22],
        [axisY - 30, 0, axisY + 2, height],
        [width - 28, axisX - 22, width, axisX],
        [axisY, 0, axisY + 22, 22],
    ];

    return curves.flatMap(({ index, text, points }) => {
        const w = (text.length * CURVE_LETTER.width) / 2;
        const h = CURVE_LETTER.height / 2;
        let best: { x: number; y: number; box: Box; cost: number } | null = null;
        for (let step = 1; step < steps; step += 1) {
            const [px, py] = points[step]!;
            const [dx, dy] = [points[step + 1]![0] - points[step - 1]![0], points[step + 1]![1] - points[step - 1]![1]];
            const length = Math.hypot(dx, dy);
            if (!Number.isFinite(length) || py < 0 || py > height) continue;
            // Straight away from the curve, just so far that the nearest corner of the text clears it.
            const away = (w * Math.abs(dy) + h * Math.abs(dx)) / length + 7;
            for (const side of [1, -1]) {
                const [x, y] = [px + (side * away * dy) / length, py - (side * away * dx) / length];
                const box: Box = [x - w, y - h, x + w, y + h];
                if (box[0] < 5 || box[1] < 5 || box[2] > width - 5 || box[3] > height - 5) continue;
                const cost =
                    taken.filter(other => overlap(other, box)).length * 1000 +
                    scales.filter(scale => overlap(scale, box)).length * 100 -
                    (step / steps) * 100;
                if (!best || cost < best.cost) best = { x, y, box, cost };
            }
        }
        if (!best) return [];
        taken.push(best.box);
        return [{ index, text, x: round(best.x), y: round(best.y) }];
    });
}

function Arrowheads({ prefix }: { prefix: string }) {
    return (
        <defs>
            {(Object.keys(TONE_COLOR) as Tone[]).map(tone => (
                <marker
                    key={tone}
                    id={`${prefix}-arrow-${tone}`}
                    viewBox="0 0 10 10"
                    refX="9"
                    refY="5"
                    markerWidth="7"
                    markerHeight="7"
                    orient="auto-start-reverse">
                    <path d="M0,0 L10,5 L0,10 z" fill={TONE_COLOR[tone]} />
                </marker>
            ))}
        </defs>
    );
}

function ItemShape({ item, view, prefix }: { item: FigureItem; view: View; prefix: string }) {
    const { pick, language } = useI18n();
    const { toPx } = geometry(view);
    const color = TONE_COLOR[item.tone ?? "cyan"];
    /** What stands next to a shape: a word in the learner's language, 0.5 with its decimal comma. */
    const written = (text: Text) => localNumbers(pick(text), language);
    switch (item.kind) {
        case "fn": {
            const node = tryParse(item.expr);
            if (!node) return null;
            return (
                <path
                    d={graphPath(node, view, {}, item.domain)}
                    fill="none"
                    stroke={color}
                    strokeWidth={2.75}
                    strokeDasharray={item.dashed ? "8 6" : undefined}
                    strokeLinejoin="round"
                />
            );
        }
        case "point": {
            const [px, py] = toPx(...item.at);
            return (
                <g>
                    <circle
                        cx={px}
                        cy={py}
                        r={6}
                        fill={item.hollow ? "var(--color-gm-void)" : color}
                        stroke={color}
                        strokeWidth={2.5}
                    />
                    {item.label && (
                        <text x={px + 9} y={py - 9} className="plane-label" fill={color}>
                            {written(item.label)}
                        </text>
                    )}
                </g>
            );
        }
        case "segment": {
            const [x1, y1] = toPx(...item.from);
            const [x2, y2] = toPx(...item.to);
            return (
                <g>
                    <line
                        x1={x1}
                        y1={y1}
                        x2={x2}
                        y2={y2}
                        stroke={color}
                        strokeWidth={2.5}
                        strokeDasharray={item.dashed ? "7 5" : undefined}
                    />
                    {item.label && (
                        <text x={(x1 + x2) / 2 + 6} y={(y1 + y2) / 2 - 6} className="plane-label" fill={color}>
                            {written(item.label)}
                        </text>
                    )}
                </g>
            );
        }
        case "polygon": {
            const corners = item.points.map(point => toPx(...point));
            const cx = corners.reduce((sum, [x]) => sum + x, 0) / corners.length;
            const cy = corners.reduce((sum, [, y]) => sum + y, 0) / corners.length;
            return (
                <g>
                    <polygon
                        points={corners.map(([x, y]) => `${x},${y}`).join(" ")}
                        fill={item.fill ? color : "none"}
                        fillOpacity={0.18}
                        stroke={color}
                        strokeWidth={2.5}
                        strokeLinejoin="round"
                    />
                    {item.labels?.map((label, index) => {
                        const [x, y] = corners[index]!;
                        const dx = x - cx;
                        const dy = y - cy;
                        const length = Math.hypot(dx, dy) || 1;
                        return (
                            <text
                                key={index}
                                x={x + (dx / length) * 16}
                                y={y + (dy / length) * 16 + 5}
                                textAnchor="middle"
                                className="plane-label"
                                fill={color}>
                                {written(label)}
                            </text>
                        );
                    })}
                </g>
            );
        }
        case "vector": {
            const [x1, y1] = toPx(...(item.from ?? [0, 0]));
            const [x2, y2] = toPx(...item.to);
            return (
                <g>
                    <line
                        x1={x1}
                        y1={y1}
                        x2={x2}
                        y2={y2}
                        stroke={color}
                        strokeWidth={2.75}
                        markerEnd={`url(#${prefix}-arrow-${item.tone ?? "cyan"})`}
                    />
                    {item.label && (
                        <text x={(x1 + x2) / 2 + 8} y={(y1 + y2) / 2 - 8} className="plane-label" fill={color}>
                            {written(item.label)}
                        </text>
                    )}
                </g>
            );
        }
        case "circle": {
            const [cx, cy] = toPx(...item.center);
            const [rx] = toPx(item.center[0] + item.r, item.center[1]);
            return (
                <circle
                    cx={cx}
                    cy={cy}
                    r={Math.abs(rx - cx)}
                    fill={item.fill ? color : "none"}
                    fillOpacity={0.15}
                    stroke={color}
                    strokeWidth={2.5}
                />
            );
        }
        case "area": {
            const upper = tryParse(item.expr);
            const lower = item.lower ? tryParse(item.lower) : null;
            if (!upper) return null;
            const steps = 160;
            const top: string[] = [];
            const bottom: string[] = [];
            for (let index = 0; index <= steps; index += 1) {
                const x = item.from + ((item.to - item.from) * index) / steps;
                const y1 = evaluate(upper, { x });
                const y0 = lower ? evaluate(lower, { x }) : 0;
                if (!Number.isFinite(y1) || !Number.isFinite(y0)) continue;
                top.push(toPx(x, y1).join(","));
                bottom.unshift(toPx(x, y0).join(","));
            }
            return <polygon points={[...top, ...bottom].join(" ")} fill={color} fillOpacity={0.25} stroke="none" />;
        }
        case "text": {
            const [px, py] = toPx(...item.at);
            const text = written(item.text);
            return (
                <text
                    x={inside(px, text, POINT_LETTER.width)}
                    y={py}
                    textAnchor="middle"
                    className="plane-label"
                    fill={color}>
                    {text}
                </text>
            );
        }
        case "vline": {
            const [px] = toPx(item.x, 0);
            const { height } = geometry(view);
            return (
                <line
                    x1={px}
                    x2={px}
                    y1={0}
                    y2={height}
                    stroke={color}
                    strokeWidth={2}
                    strokeDasharray={item.dashed ? "7 5" : undefined}
                />
            );
        }
    }
}

export interface PlaneProps {
    view: View;
    grid?: number;
    axes?: boolean;
    items?: readonly FigureItem[];
    /** Extra SVG drawn on top (in pixel coordinates; use `geometry(view)`). */
    children?: ReactNode;
    /** Makes the plane clickable: called with the snapped point. */
    onPick?: (point: Pt) => void;
    snap?: number;
    label: string;
    className?: string;
}

export function Plane({
    view,
    grid = 1,
    axes = true,
    items = [],
    children,
    onPick,
    snap = 1,
    label,
    className,
}: PlaneProps) {
    const { pick: read, language } = useI18n();
    const prefix = useId().replace(/:/g, "");
    const svgRef = useRef<SVGSVGElement>(null);
    const [xmin, xmax, ymin, ymax] = view;
    const { width, height, equal, toPx, fromPx } = geometry(view);

    const gridLines = useMemo(() => {
        if (!grid) return [];
        const lines: { key: string; x1: number; y1: number; x2: number; y2: number; major: boolean }[] = [];
        const step = grid * Math.max(1, Math.ceil((xmax - xmin) / grid / 40));
        // With unequal units a square grid makes no sense: one line per axis number instead.
        const stepX = equal ? step : labelStep(xmax - xmin);
        const stepY = equal ? step : labelStep(ymax - ymin);
        for (let x = Math.ceil(xmin / stepX) * stepX; x <= xmax + 1e-9; x += stepX) {
            const [px] = toPx(x, 0);
            lines.push({ key: `x${x}`, x1: px, y1: 0, x2: px, y2: height, major: Math.abs(x) < 1e-9 });
        }
        for (let y = Math.ceil(ymin / stepY) * stepY; y <= ymax + 1e-9; y += stepY) {
            const [, py] = toPx(0, y);
            lines.push({ key: `y${y}`, x1: 0, y1: py, x2: width, y2: py, major: Math.abs(y) < 1e-9 });
        }
        return lines;
    }, [grid, equal, xmin, xmax, ymin, ymax, toPx, width, height]);

    const ticks = useMemo(() => {
        if (!axes) return { x: [] as number[], y: [] as number[] };
        const common = labelStep(Math.max(xmax - xmin, ymax - ymin));
        const stepX = equal ? common : labelStep(xmax - xmin);
        const stepY = equal ? common : labelStep(ymax - ymin);
        const x: number[] = [];
        const y: number[] = [];
        for (let value = Math.ceil(xmin / stepX) * stepX; value <= xmax; value += stepX)
            if (Math.abs(value) > 1e-9 && value < xmax - stepX * 0.3) x.push(Number(value.toFixed(9)));
        for (let value = Math.ceil(ymin / stepY) * stepY; value <= ymax; value += stepY)
            if (Math.abs(value) > 1e-9 && value < ymax - stepY * 0.3) y.push(Number(value.toFixed(9)));
        return { x, y };
    }, [axes, equal, xmin, xmax, ymin, ymax]);

    const curveLabels = useMemo(
        () => placeCurveLabels(items, [xmin, xmax, ymin, ymax], text => localNumbers(read(text), language)),
        [items, xmin, xmax, ymin, ymax, read, language],
    );

    const [originX, originY] = toPx(0, 0);
    const axisX = Math.min(Math.max(originY, 0), height);
    const axisY = Math.min(Math.max(originX, 0), width);
    /** The numbers of the y axis stand on its left, unless the edge of the picture would cut them. */
    const tickRoom = 8 + TICK_LETTER * Math.max(0, ...ticks.y.map(value => niceNumber(value, language).length));

    const pick = (event: PointerEvent<SVGSVGElement>) => {
        if (!onPick || !svgRef.current) return;
        const matrix = svgRef.current.getScreenCTM();
        if (!matrix) return;
        const point = svgRef.current.createSVGPoint();
        point.x = event.clientX;
        point.y = event.clientY;
        const local = point.matrixTransform(matrix.inverse());
        const [x, y] = fromPx(local.x, local.y);
        const snapped: Pt = [
            Number((Math.round(x / snap) * snap).toFixed(6)),
            Number((Math.round(y / snap) * snap).toFixed(6)),
        ];
        if (snapped[0] < xmin || snapped[0] > xmax || snapped[1] < ymin || snapped[1] > ymax) return;
        onPick(snapped);
    };

    return (
        <svg
            ref={svgRef}
            viewBox={`0 0 ${width} ${height}`}
            role="img"
            aria-label={plainTex(label)}
            onPointerDown={onPick ? pick : undefined}
            className={`bg-gm-void border-gm-line block h-auto w-full touch-manipulation rounded-[0.85rem] border-2 ${
                onPick ? "cursor-crosshair" : ""
            } ${className ?? ""}`}>
            <Arrowheads prefix={prefix} />
            <clipPath id={`${prefix}-clip`}>
                <rect x={0} y={0} width={width} height={height} />
            </clipPath>
            <g stroke="var(--color-gm-line)" strokeWidth={1} opacity={0.55}>
                {gridLines.map(line => (
                    <line key={line.key} x1={line.x1} y1={line.y1} x2={line.x2} y2={line.y2} />
                ))}
            </g>
            {axes && (
                <g>
                    <line
                        x1={0}
                        y1={axisX}
                        x2={width}
                        y2={axisX}
                        stroke="var(--color-gm-ink-dim)"
                        strokeWidth={1.5}
                        markerEnd={`url(#${prefix}-arrow-ink)`}
                    />
                    <line
                        x1={axisY}
                        y1={height}
                        x2={axisY}
                        y2={0}
                        stroke="var(--color-gm-ink-dim)"
                        strokeWidth={1.5}
                        markerEnd={`url(#${prefix}-arrow-ink)`}
                    />
                    <text x={width - 14} y={axisX - 8} className="plane-axis" textAnchor="end">
                        x
                    </text>
                    <text x={axisY + 9} y={16} className="plane-axis">
                        y
                    </text>
                    {ticks.x.map(value => {
                        const [px] = toPx(value, 0);
                        const number = niceNumber(value, language);
                        return (
                            <g key={`tx${value}`}>
                                <line x1={px} x2={px} y1={axisX - 4} y2={axisX + 4} stroke="var(--color-gm-ink-dim)" />
                                <text
                                    x={inside(px, number, TICK_LETTER)}
                                    y={Math.min(axisX + 18, height - 4)}
                                    textAnchor="middle"
                                    className="plane-tick">
                                    {number}
                                </text>
                            </g>
                        );
                    })}
                    {ticks.y.map(value => {
                        const [, py] = toPx(0, value);
                        return (
                            <g key={`ty${value}`}>
                                <line x1={axisY - 4} x2={axisY + 4} y1={py} y2={py} stroke="var(--color-gm-ink-dim)" />
                                <text
                                    x={axisY > tickRoom ? axisY - 8 : axisY + 8}
                                    y={Math.min(py + 5, height - 4)}
                                    textAnchor={axisY > tickRoom ? "end" : "start"}
                                    className="plane-tick">
                                    {niceNumber(value, language)}
                                </text>
                            </g>
                        );
                    })}
                </g>
            )}
            <g clipPath={`url(#${prefix}-clip)`}>
                {items.map((item, index) => (
                    <ItemShape key={index} item={item} view={view} prefix={prefix} />
                ))}
                {curveLabels.map(({ index, text, x, y }) => (
                    <text
                        key={index}
                        x={x}
                        y={y}
                        textAnchor="middle"
                        dominantBaseline="central"
                        className="plane-label plane-curve"
                        fill={TONE_COLOR[items[index]!.tone ?? "cyan"]}>
                        {text}
                    </text>
                ))}
                {children}
            </g>
        </svg>
    );
}
