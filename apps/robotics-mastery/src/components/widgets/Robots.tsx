"use client";

import { DEG, forwardKinematics, reach, type Pose2, type Vec2 } from "~/lib/robotics";

import type { Mapper } from "./Plane";

/** An arc for an angle label: from `start` degrees sweeping `sweep` degrees around a centre, radius in px. */
function arcPath(cx: number, cy: number, radius: number, start: number, sweep: number): string {
    const a0 = start * DEG;
    const a1 = (start + sweep) * DEG;
    // SVG y points down, so angles are mirrored.
    const x0 = cx + radius * Math.cos(a0);
    const y0 = cy - radius * Math.sin(a0);
    const x1 = cx + radius * Math.cos(a1);
    const y1 = cy - radius * Math.sin(a1);
    const large = Math.abs(sweep) > 180 ? 1 : 0;
    const flag = sweep > 0 ? 0 : 1;
    return `M${x0},${y0} A${radius},${radius} 0 ${large} ${flag} ${x1},${y1}`;
}

/** The reachable area of an arm: a ring between the shortest and the longest reach. */
export function Workspace({ map, links }: { map: Mapper; links: readonly number[] }) {
    const { min, max } = reach(links);
    const cx = map.x(0);
    const cy = map.y(0);
    return (
        <g aria-hidden="true">
            <circle cx={cx} cy={cy} r={max * map.scale} className="fill-gm-grape" opacity={0.08} />
            <circle cx={cx} cy={cy} r={max * map.scale} className="stroke-gm-grape fill-none" strokeDasharray="3 5" strokeWidth={1.5} />
            {min > 0 && (
                <>
                    <circle cx={cx} cy={cy} r={min * map.scale} className="fill-gm-void" />
                    <circle cx={cx} cy={cy} r={min * map.scale} className="stroke-gm-grape fill-none" strokeDasharray="3 5" strokeWidth={1.5} />
                </>
            )}
        </g>
    );
}

/**
 * A planar serial arm drawn from its joint angles: base, links, joints, the angle arcs θ1, θ2, …
 * and a gripper at the tip. `ghost` draws a faint second arm (the other IK solution).
 */
export function ArmDrawing({
    map,
    links,
    angles,
    ghost,
    showAngles = true,
    muted,
}: {
    map: Mapper;
    links: readonly number[];
    angles: readonly number[];
    ghost?: boolean;
    showAngles?: boolean;
    muted?: boolean;
}) {
    const { points, heading } = forwardKinematics(links, angles);
    const px = points.map(([x, y]) => [map.x(x), map.y(y)] as const);
    const tip = px[px.length - 1]!;
    const width = Math.max(8, Math.min(16, map.scale * 0.22));
    const opacity = ghost ? 0.3 : muted ? 0.55 : 1;
    let absolute = 0;
    return (
        <g aria-hidden="true" opacity={opacity}>
            {!ghost && (
                <rect
                    x={px[0]![0] - 22}
                    y={px[0]![1] + 6}
                    width={44}
                    height={12}
                    rx={3}
                    className="fill-gm-line stroke-gm-grape-hi"
                    strokeWidth={1.5}
                />
            )}
            {px.slice(1).map((point, index) => {
                const from = px[index]!;
                return (
                    <g key={index}>
                        <line
                            x1={from[0]}
                            y1={from[1]}
                            x2={point[0]}
                            y2={point[1]}
                            className="stroke-gm-grape-edge"
                            strokeWidth={width + 4}
                            strokeLinecap="round"
                        />
                        <line
                            x1={from[0]}
                            y1={from[1]}
                            x2={point[0]}
                            y2={point[1]}
                            className={ghost ? "stroke-gm-ink-dim" : "stroke-gm-grape"}
                            strokeWidth={width}
                            strokeLinecap="round"
                        />
                    </g>
                );
            })}
            {showAngles &&
                !ghost &&
                angles.map((angle, index) => {
                    const joint = px[index]!;
                    const start = absolute;
                    absolute += angle;
                    if (Math.abs(angle) < 0.5) return null;
                    const radius = 22 + index * 2;
                    const mid = (start + angle / 2) * DEG;
                    return (
                        <g key={`a${index}`}>
                            {index > 0 && (
                                <line
                                    x1={joint[0]}
                                    y1={joint[1]}
                                    x2={joint[0] + 34 * Math.cos(start * DEG)}
                                    y2={joint[1] - 34 * Math.sin(start * DEG)}
                                    className="stroke-gm-ink-dim"
                                    strokeWidth={1.5}
                                    strokeDasharray="3 3"
                                />
                            )}
                            <path d={arcPath(joint[0], joint[1], radius, start, angle)} fill="none" className="stroke-gm-cyan" strokeWidth={2} />
                            <text
                                x={joint[0] + (radius + 13) * Math.cos(mid)}
                                y={joint[1] - (radius + 13) * Math.sin(mid) + 4}
                                textAnchor="middle"
                                className="fill-gm-cyan text-[12px] font-bold italic">
                                {`θ${index + 1}`}
                            </text>
                        </g>
                    );
                })}
            {px.slice(0, -1).map((point, index) => (
                <g key={`j${index}`}>
                    <circle cx={point[0]} cy={point[1]} r={width * 0.62} className="fill-gm-deep stroke-gm-ink" strokeWidth={2.5} />
                    <circle cx={point[0]} cy={point[1]} r={2.5} className="fill-gm-ink" />
                </g>
            ))}
            <Gripper x={tip[0]} y={tip[1]} heading={heading} ghost={ghost} />
        </g>
    );
}

function Gripper({ x, y, heading, ghost }: { x: number; y: number; heading: number; ghost?: boolean }) {
    return (
        <g transform={`translate(${x} ${y}) rotate(${-heading})`}>
            <path d="M-2 0 L8 -9 L16 -9 M-2 0 L8 9 L16 9" fill="none" className={ghost ? "stroke-gm-ink-dim" : "stroke-gm-ink"} strokeWidth={3.5} strokeLinecap="round" strokeLinejoin="round" />
            <circle r={3.5} className={ghost ? "fill-gm-ink-dim" : "fill-gm-cyan"} />
        </g>
    );
}

/** A differential-drive robot seen from above: body, two wheels, a heading notch. */
export function DriveRobot({ map, pose, ghost, size = 0.3 }: { map: Mapper; pose: Pose2; ghost?: boolean; size?: number }) {
    const s = size * map.scale;
    return (
        <g transform={`translate(${map.x(pose.x)} ${map.y(pose.y)}) rotate(${-pose.theta})`} opacity={ghost ? 0.5 : 1} aria-hidden="true">
            <rect
                x={-s / 2}
                y={-s / 2}
                width={s}
                height={s}
                rx={s * 0.2}
                className={ghost ? "fill-none stroke-gm-cyan" : "fill-gm-grape stroke-gm-ink"}
                strokeWidth={2}
                strokeDasharray={ghost ? "4 3" : undefined}
            />
            {!ghost && (
                <>
                    <rect x={-s * 0.3} y={-s * 0.62} width={s * 0.6} height={s * 0.16} rx={2} className="fill-gm-ink" />
                    <rect x={-s * 0.3} y={s * 0.46} width={s * 0.6} height={s * 0.16} rx={2} className="fill-gm-ink" />
                </>
            )}
            <path d={`M${s * 0.1} ${-s * 0.22} L${s * 0.42} 0 L${s * 0.1} ${s * 0.22}`} className={ghost ? "fill-gm-cyan" : "fill-gm-cyan"} />
        </g>
    );
}

export function PathLine({ map, path }: { map: Mapper; path: readonly Pose2[] }) {
    const d = path.map((pose, index) => `${index === 0 ? "M" : "L"}${map.x(pose.x).toFixed(1)},${map.y(pose.y).toFixed(1)}`).join("");
    return <path d={d} fill="none" className="stroke-gm-lime" strokeWidth={2.5} strokeDasharray="1 0" aria-hidden="true" />;
}

export function Obstacle({ map, box }: { map: Mapper; box: readonly [number, number, number, number] }) {
    const [x, y, w, h] = box;
    return (
        <rect
            x={map.x(x)}
            y={map.y(y + h)}
            width={w * map.scale}
            height={h * map.scale}
            className="fill-gm-coral stroke-gm-coral-edge"
            fillOpacity={0.25}
            strokeWidth={2}
            aria-hidden="true"
        />
    );
}

export type { Vec2 };
