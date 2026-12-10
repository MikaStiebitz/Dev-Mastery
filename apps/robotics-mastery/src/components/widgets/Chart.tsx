"use client";

import { formatNumber } from "~/lib/calc";

export interface Series {
    values: readonly number[];
    /** Tailwind stroke class, e.g. "stroke-gm-cyan". */
    tone: string;
    label: string;
    width?: number;
    dashed?: boolean;
    /** Draw as steps (a digital or PWM signal). */
    step?: boolean;
}

export interface Guide {
    y: number;
    tone: string;
    label?: string;
    dashed?: boolean;
}

/** Keeps at most `max` points, always the first and the last. */
function thin(length: number, max: number): number[] {
    if (length <= max) return Array.from({ length }, (_, i) => i);
    const out: number[] = [];
    const step = (length - 1) / (max - 1);
    for (let i = 0; i < max; i += 1) out.push(Math.round(i * step));
    return out;
}

/**
 * A time chart: one or more series over the same time axis, optional horizontal guides (the
 * setpoint, a tolerance band) and a legend. Drawn as SVG, scales to its container.
 */
export function Chart({
    t,
    series,
    yMin,
    yMax,
    guides = [],
    band,
    language,
    label,
    xUnit = "s",
    yUnit = "",
    height = 220,
}: {
    t: readonly number[];
    series: readonly Series[];
    yMin: number;
    yMax: number;
    guides?: readonly Guide[];
    /** A shaded horizontal band [low, high], e.g. ±5 % around the setpoint. */
    band?: readonly [number, number];
    language: string;
    label: string;
    xUnit?: string;
    yUnit?: string;
    height?: number;
}) {
    const width = 560;
    const pad = { left: 44, right: 12, top: 12, bottom: 26 };
    const innerW = width - pad.left - pad.right;
    const innerH = height - pad.top - pad.bottom;
    const tMax = t[t.length - 1] ?? 1;
    const sx = (value: number) => pad.left + (value / tMax) * innerW;
    const sy = (value: number) => pad.top + ((yMax - Math.min(yMax, Math.max(yMin, value))) / (yMax - yMin)) * innerH;
    const indexes = thin(t.length, 480);

    const yTicks = [yMin, (yMin + yMax) / 2, yMax];
    const xTicks = [0, tMax / 4, tMax / 2, (3 * tMax) / 4, tMax];

    return (
        <figure className="grid gap-2">
            <svg viewBox={`0 0 ${width} ${height}`} role="img" aria-label={label} className="gm-inset block h-auto w-full">
                <g aria-hidden="true">
                    {band && (
                        <rect
                            x={pad.left}
                            width={innerW}
                            y={sy(band[1])}
                            height={Math.max(1, sy(band[0]) - sy(band[1]))}
                            className="fill-gm-lime"
                            opacity={0.12}
                        />
                    )}
                    {yTicks.map(value => (
                        <g key={`y${value}`}>
                            <line x1={pad.left} x2={width - pad.right} y1={sy(value)} y2={sy(value)} className="stroke-gm-deep" />
                            <text x={pad.left - 6} y={sy(value) + 4} textAnchor="end" className="fill-gm-ink-dim text-[11px] tabular-nums">
                                {formatNumber(value, language, 3)}
                                {yUnit}
                            </text>
                        </g>
                    ))}
                    {xTicks.map(value => (
                        <text
                            key={`x${value}`}
                            x={sx(value)}
                            y={height - 8}
                            textAnchor="middle"
                            className="fill-gm-ink-dim text-[11px] tabular-nums">
                            {formatNumber(value, language, 3)} {xUnit}
                        </text>
                    ))}
                    {guides.map(guide => (
                        <g key={`${guide.y}-${guide.tone}`}>
                            <line
                                x1={pad.left}
                                x2={width - pad.right}
                                y1={sy(guide.y)}
                                y2={sy(guide.y)}
                                className={guide.tone}
                                strokeWidth={1.5}
                                strokeDasharray={guide.dashed ? "6 4" : undefined}
                            />
                            {guide.label && (
                                <text x={width - pad.right - 4} y={sy(guide.y) - 5} textAnchor="end" className="fill-gm-ink-soft text-[11px]">
                                    {guide.label}
                                </text>
                            )}
                        </g>
                    ))}
                    {series.map(item => {
                        let d = "";
                        indexes.forEach((i, n) => {
                            const x = sx(t[i]!);
                            const y = sy(item.values[i] ?? 0);
                            if (n === 0) d += `M${x.toFixed(1)},${y.toFixed(1)}`;
                            else if (item.step) {
                                const prev = sy(item.values[indexes[n - 1]!] ?? 0);
                                d += `L${x.toFixed(1)},${prev.toFixed(1)}L${x.toFixed(1)},${y.toFixed(1)}`;
                            } else d += `L${x.toFixed(1)},${y.toFixed(1)}`;
                        });
                        return (
                            <path
                                key={item.label}
                                d={d}
                                fill="none"
                                className={item.tone}
                                strokeWidth={item.width ?? 2}
                                strokeLinejoin="round"
                                strokeDasharray={item.dashed ? "5 4" : undefined}
                            />
                        );
                    })}
                </g>
            </svg>
            <figcaption className="flex flex-wrap gap-x-4 gap-y-1 text-xs">
                {series.map(item => (
                    <span key={item.label} className="text-gm-ink-soft inline-flex items-center gap-1.5">
                        <svg width="18" height="6" aria-hidden="true">
                            <line
                                x1="0"
                                x2="18"
                                y1="3"
                                y2="3"
                                className={item.tone}
                                strokeWidth={3}
                                strokeDasharray={item.dashed ? "4 3" : undefined}
                            />
                        </svg>
                        {item.label}
                    </span>
                ))}
                {guides
                    .filter(guide => guide.label)
                    .map(guide => (
                        <span key={`g${guide.label}`} className="text-gm-ink-soft inline-flex items-center gap-1.5">
                            <svg width="18" height="6" aria-hidden="true">
                                <line x1="0" x2="18" y1="3" y2="3" className={guide.tone} strokeWidth={2} strokeDasharray="4 3" />
                            </svg>
                            {guide.label}
                        </span>
                    ))}
            </figcaption>
        </figure>
    );
}
