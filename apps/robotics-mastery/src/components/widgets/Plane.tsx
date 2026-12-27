"use client";

import {
    useCallback,
    useEffect,
    useRef,
    useState,
    type ReactNode,
    type PointerEvent as ReactPointerEvent,
    type RefObject,
} from "react";

import { formatNumber } from "~/lib/calc";

export interface View {
    xMin: number;
    xMax: number;
    yMin: number;
    yMax: number;
}

/** World units to SVG pixels, with y pointing up as in every maths and robotics drawing. */
export interface Mapper {
    x: (value: number) => number;
    y: (value: number) => number;
    /** Pixels per world unit. */
    scale: number;
    width: number;
    height: number;
    view: View;
}

export function makeMapper(view: View, width: number): Mapper {
    const scale = width / (view.xMax - view.xMin);
    const height = (view.yMax - view.yMin) * scale;
    return {
        x: value => (value - view.xMin) * scale,
        y: value => (view.yMax - value) * scale,
        scale,
        width,
        height,
        view,
    };
}

/**
 * The width a drawing has on screen, so that it is laid out in real pixels: on a phone the labels
 * and marks keep their size instead of shrinking with the picture. Never more than `max` (on a
 * wide screen the drawing simply scales up), and `max` until it is measured (server render, tests).
 */
export function useFittedWidth<T extends Element>(max: number, min = 240): [RefObject<T | null>, number] {
    const ref = useRef<T>(null);
    const [width, setWidth] = useState(max);
    useEffect(() => {
        const node = ref.current;
        if (!node || typeof ResizeObserver === "undefined") return;
        const measure = () => {
            const box = node.clientWidth || node.getBoundingClientRect().width;
            if (box > 0) setWidth(Math.round(Math.min(max, Math.max(min, box))));
        };
        measure();
        const observer = new ResizeObserver(measure);
        observer.observe(node);
        return () => observer.disconnect();
    }, [max, min]);
    return [ref, width];
}

function ticks(min: number, max: number, step: number): number[] {
    const out: number[] = [];
    for (let v = Math.ceil(min / step - 1e-9) * step; v <= max + 1e-9; v += step) out.push(Math.round(v * 1e6) / 1e6);
    return out;
}

/**
 * A coordinate plane: grid, axes with labels, and whatever the children draw on it. With
 * `onPoint`, pressing or dragging on the plane reports the world point under the pointer.
 */
export function Plane({
    view,
    width = 480,
    grid = 1,
    labelEvery = 1,
    language,
    label,
    axisNames = ["x", "y"],
    onPoint,
    children,
}: {
    view: View;
    width?: number;
    grid?: number;
    /** Label every n-th grid line. */
    labelEvery?: number;
    language: string;
    /** The accessible name of the drawing. */
    label: string;
    axisNames?: readonly [string, string];
    onPoint?: (point: [number, number]) => void;
    children: (map: Mapper) => ReactNode;
}) {
    const [svgRef, fitted] = useFittedWidth<SVGSVGElement>(width);
    const map = makeMapper(view, fitted);
    const dragging = useRef(false);

    const report = useCallback(
        (event: ReactPointerEvent<SVGSVGElement>) => {
            const svg = svgRef.current;
            if (!svg || !onPoint) return;
            const ctm = svg.getScreenCTM();
            if (!ctm) return;
            const point = new DOMPoint(event.clientX, event.clientY).matrixTransform(ctm.inverse());
            onPoint([view.xMin + point.x / map.scale, view.yMax - point.y / map.scale]);
        },
        [onPoint, view.xMin, view.yMax, map.scale],
    );

    const xs = ticks(view.xMin, view.xMax, grid);
    const ys = ticks(view.yMin, view.yMax, grid);
    const step = grid * labelEvery;
    const isLabelled = (value: number) => Math.abs(value / step - Math.round(value / step)) < 1e-6 && value !== 0;

    return (
        <svg
            ref={svgRef}
            viewBox={`0 0 ${map.width} ${map.height}`}
            role="img"
            aria-label={label}
            className={`gm-inset block h-auto w-full select-none ${onPoint ? "cursor-crosshair touch-none" : ""}`}
            onPointerDown={
                onPoint
                    ? event => {
                          dragging.current = true;
                          event.currentTarget.setPointerCapture(event.pointerId);
                          report(event);
                      }
                    : undefined
            }
            onPointerMove={onPoint ? event => dragging.current && report(event) : undefined}
            onPointerUp={onPoint ? () => (dragging.current = false) : undefined}
            onPointerCancel={onPoint ? () => (dragging.current = false) : undefined}>
            <g aria-hidden="true">
                {xs.map(value => (
                    <line
                        key={`gx${value}`}
                        x1={map.x(value)}
                        x2={map.x(value)}
                        y1={0}
                        y2={map.height}
                        className="stroke-gm-deep"
                        strokeWidth={1}
                    />
                ))}
                {ys.map(value => (
                    <line
                        key={`gy${value}`}
                        y1={map.y(value)}
                        y2={map.y(value)}
                        x1={0}
                        x2={map.width}
                        className="stroke-gm-deep"
                        strokeWidth={1}
                    />
                ))}
                {view.yMin <= 0 && view.yMax >= 0 && (
                    <line
                        x1={0}
                        x2={map.width}
                        y1={map.y(0)}
                        y2={map.y(0)}
                        className="stroke-gm-line"
                        strokeWidth={2}
                    />
                )}
                {view.xMin <= 0 && view.xMax >= 0 && (
                    <line
                        y1={0}
                        y2={map.height}
                        x1={map.x(0)}
                        x2={map.x(0)}
                        className="stroke-gm-line"
                        strokeWidth={2}
                    />
                )}
                {xs.filter(isLabelled).map(value => (
                    <text
                        key={`lx${value}`}
                        // A label on the left or right edge is aligned inwards, so "−1" is not cut in half.
                        x={Math.min(map.width - 3, Math.max(3, map.x(value)))}
                        y={Math.min(map.height - 4, Math.max(12, map.y(0) + 14))}
                        textAnchor={map.x(value) < 10 ? "start" : map.x(value) > map.width - 10 ? "end" : "middle"}
                        className="fill-gm-ink-dim text-[11px] tabular-nums">
                        {formatNumber(value, language)}
                    </text>
                ))}
                {ys.filter(isLabelled).map(value => (
                    <text
                        key={`ly${value}`}
                        x={Math.min(map.width - 4, Math.max(4, map.x(0) - 6))}
                        // Kept inside the drawing at the top and bottom edge as well.
                        y={Math.min(map.height - 3, Math.max(11, map.y(value) + 4))}
                        textAnchor={map.x(0) - 6 < 20 ? "start" : "end"}
                        className="fill-gm-ink-dim text-[11px] tabular-nums">
                        {formatNumber(value, language)}
                    </text>
                ))}
                <text
                    x={map.width - 8}
                    y={Math.max(14, map.y(0) - 6)}
                    textAnchor="end"
                    className="fill-gm-ink-dim text-[12px] italic">
                    {axisNames[0]}
                </text>
                <text x={Math.max(8, map.x(0) + 6)} y={14} className="fill-gm-ink-dim text-[12px] italic">
                    {axisNames[1]}
                </text>
            </g>
            {children(map)}
        </svg>
    );
}

/** A target marker: a ring with a cross, in the signature colour. */
export function TargetMark({
    map,
    point,
    reached,
}: {
    map: Mapper;
    point: readonly [number, number];
    reached?: boolean;
}) {
    const cx = map.x(point[0]);
    const cy = map.y(point[1]);
    const tone = reached ? "stroke-gm-lime" : "stroke-gm-cyan";
    return (
        <g aria-hidden="true">
            <circle cx={cx} cy={cy} r={11} className={`${tone} fill-none`} strokeWidth={2.5} strokeDasharray="4 3" />
            <line x1={cx - 6} x2={cx + 6} y1={cy} y2={cy} className={tone} strokeWidth={2} />
            <line x1={cx} x2={cx} y1={cy - 6} y2={cy + 6} className={tone} strokeWidth={2} />
        </g>
    );
}

/** A coordinate frame: red-ish x-axis and mint y-axis arrows of `length` world units. */
export function FrameAxes({
    map,
    pose,
    length = 1,
    label,
    muted,
}: {
    map: Mapper;
    pose: { x: number; y: number; theta: number };
    length?: number;
    label?: string;
    muted?: boolean;
}) {
    const c = Math.cos((pose.theta * Math.PI) / 180);
    const s = Math.sin((pose.theta * Math.PI) / 180);
    const ox = map.x(pose.x);
    const oy = map.y(pose.y);
    const ax = [map.x(pose.x + c * length), map.y(pose.y + s * length)] as const;
    const ay = [map.x(pose.x - s * length), map.y(pose.y + c * length)] as const;
    const opacity = muted ? 0.45 : 1;
    return (
        <g aria-hidden="true" opacity={opacity}>
            <Arrow from={[ox, oy]} to={ax} className="stroke-gm-coral fill-gm-coral" />
            <Arrow from={[ox, oy]} to={ay} className="stroke-gm-lime fill-gm-lime" />
            <circle cx={ox} cy={oy} r={4} className="fill-gm-ink" />
            {label && (
                // The world frame's label above its x-axis: both frames start in the same place.
                <text
                    x={ox - 8}
                    y={muted ? oy - 7 : oy + 16}
                    textAnchor="end"
                    className="fill-gm-ink-soft text-[12px] font-semibold">
                    {label}
                </text>
            )}
        </g>
    );
}

export function Arrow({
    from,
    to,
    className,
    width = 2.5,
}: {
    from: readonly [number, number];
    to: readonly [number, number];
    className: string;
    width?: number;
}) {
    const angle = Math.atan2(to[1] - from[1], to[0] - from[0]);
    const head = 9;
    const left = [to[0] - head * Math.cos(angle - 0.45), to[1] - head * Math.sin(angle - 0.45)];
    const right = [to[0] - head * Math.cos(angle + 0.45), to[1] - head * Math.sin(angle + 0.45)];
    return (
        <g className={className}>
            <line x1={from[0]} y1={from[1]} x2={to[0]} y2={to[1]} strokeWidth={width} strokeLinecap="round" />
            <polygon points={`${to[0]},${to[1]} ${left[0]},${left[1]} ${right[0]},${right[1]}`} strokeWidth={1} />
        </g>
    );
}
