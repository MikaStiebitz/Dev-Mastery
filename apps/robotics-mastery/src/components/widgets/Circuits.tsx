"use client";

import type { ReactNode } from "react";

import { formatNumber } from "~/lib/calc";
import { formatOhms, type Bridge, type BridgeState } from "~/lib/robotics";

/* Schematics in the European (IEC) style: resistors are boxes, wires are copper traces. */

const WIRE = "stroke-gm-grape-hi";

function Wire({ d, live }: { d: string; live?: "on" | "short" }) {
    return (
        <path
            d={d}
            fill="none"
            strokeWidth={live ? 4 : 2.5}
            strokeLinejoin="round"
            strokeLinecap="round"
            className={live === "short" ? "stroke-gm-coral" : live === "on" ? "stroke-gm-lime" : WIRE}
        />
    );
}

function Resistor({ x, y, vertical, label }: { x: number; y: number; vertical?: boolean; label: string }) {
    const w = vertical ? 22 : 54;
    const h = vertical ? 54 : 22;
    return (
        <g>
            <rect
                x={x - w / 2}
                y={y - h / 2}
                width={w}
                height={h}
                rx={3}
                className="fill-gm-night stroke-gm-cyan"
                strokeWidth={2.5}
            />
            <text
                x={vertical ? x + 18 : x}
                y={vertical ? y + 4 : y - 18}
                textAnchor={vertical ? "start" : "middle"}
                className="fill-gm-ink text-[13px] font-bold">
                {label}
            </text>
        </g>
    );
}

function Battery({ x, y, label }: { x: number; y: number; label: string }) {
    return (
        <g>
            <line x1={x - 16} x2={x + 16} y1={y - 6} y2={y - 6} className="stroke-gm-ink" strokeWidth={3} />
            <line x1={x - 9} x2={x + 9} y1={y + 6} y2={y + 6} className="stroke-gm-ink" strokeWidth={5} />
            <text x={x - 22} y={y - 10} textAnchor="end" className="fill-gm-ink-soft text-[12px]">
                +
            </text>
            <text x={x - 22} y={y + 4} textAnchor="end" className="fill-gm-ink text-[13px] font-bold">
                {label}
            </text>
        </g>
    );
}

function Ground({ x, y }: { x: number; y: number }) {
    return (
        <g className="stroke-gm-ink-dim" strokeWidth={2}>
            <line x1={x - 12} x2={x + 12} y1={y} y2={y} />
            <line x1={x - 7} x2={x + 7} y1={y + 5} y2={y + 5} />
            <line x1={x - 3} x2={x + 3} y1={y + 10} y2={y + 10} />
        </g>
    );
}

function Frame({ label, children, height = 230 }: { label: string; children: ReactNode; height?: number }) {
    return (
        <svg
            viewBox={`0 0 340 ${height}`}
            role="img"
            aria-label={label}
            className="gm-inset mx-auto block h-auto w-full max-w-md">
            <g aria-hidden="true">{children}</g>
        </svg>
    );
}

/** A voltage divider feeding an ADC pin: Vin → R1 → tap (Vout) → R2 → GND. */
export function DividerSchematic({
    vin,
    r1,
    r2,
    vout,
    language,
    label,
}: {
    vin: number;
    r1: number;
    r2: number;
    /** Shown at the tap when given (the live readout); hidden when the learner should calculate. */
    vout: number | null;
    language: string;
    label: string;
}) {
    const volts = (value: number) => `${formatNumber(value, language, 3)} V`;
    return (
        <Frame label={label}>
            <Wire d="M60 100 V30 H170 V52" />
            <Resistor x={170} y={78} vertical label={`R1 ${formatOhms(r1, language)}`} />
            <Wire d="M170 104 V132" />
            <Resistor x={170} y={158} vertical label={`R2 ${formatOhms(r2, language)}`} />
            <Wire d="M170 184 V205 H60 V128" />
            <Battery x={60} y={114} label={volts(vin)} />
            <Wire d="M170 118 H262" />
            <circle cx={170} cy={118} r={4.5} className="fill-gm-grape-hi" />
            <rect
                x={262}
                y={104}
                width={56}
                height={28}
                rx={6}
                className="fill-gm-deep stroke-gm-line"
                strokeWidth={2}
            />
            <text x={290} y={123} textAnchor="middle" className="fill-gm-ink-soft text-[12px] font-bold">
                ADC
            </text>
            <text x={262} y={96} textAnchor="start" className="fill-gm-cyan text-[13px] font-bold">
                {vout === null ? "Vout = ?" : `Vout = ${volts(vout)}`}
            </text>
            <Ground x={115} y={210} />
        </Frame>
    );
}

/** A supply, a series resistor and an LED that glows with its current. */
export function LedSchematic({
    supply,
    forward,
    resistor,
    currentMa,
    showCurrent,
    language,
    label,
}: {
    supply: number;
    forward: number;
    resistor: number;
    currentMa: number;
    showCurrent: boolean;
    language: string;
    label: string;
}) {
    const glow = Math.max(0, Math.min(1, currentMa / 20));
    const blown = currentMa > 30;
    return (
        <Frame label={label}>
            <Wire d="M60 100 V30 H116" />
            <Resistor x={143} y={30} label={`R ${formatOhms(resistor, language)}`} />
            <Wire d="M170 30 H250 V86" />
            {/* LED: anode on top, cathode bar below, pointing down the current's way. */}
            <polygon
                points="234,86 266,86 250,114"
                className={blown ? "fill-gm-coral" : "fill-gm-night stroke-gm-cyan"}
                strokeWidth={2.5}
            />
            <line x1={234} x2={266} y1={116} y2={116} className="stroke-gm-cyan" strokeWidth={3} />
            <circle cx={250} cy={100} r={26} className="fill-gm-cyan" opacity={blown ? 0 : glow * 0.45} />
            <g className="stroke-gm-cyan" strokeWidth={2} opacity={0.3 + glow * 0.7}>
                <line x1={272} y1={92} x2={286} y2={82} />
                <line x1={274} y1={104} x2={290} y2={98} />
            </g>
            <text x={296} y={120} className="fill-gm-ink-soft text-[12px]">
                {`Uf ${formatNumber(forward, language, 3)} V`}
            </text>
            <Wire d="M250 116 V205 H60 V128" />
            <Battery x={60} y={114} label={`${formatNumber(supply, language, 3)} V`} />
            {showCurrent && (
                <text x={155} y={196} textAnchor="middle" className="fill-gm-lime text-[13px] font-bold">
                    {`I = ${formatNumber(currentMa, language, 3)} mA`}
                </text>
            )}
            <Ground x={150} y={210} />
        </Frame>
    );
}

const SWITCHES = [
    { key: "hl", x: 80, y1: 40, y2: 92 },
    { key: "ll", x: 80, y1: 148, y2: 200 },
    { key: "hr", x: 260, y1: 40, y2: 92 },
    { key: "lr", x: 260, y1: 148, y2: 200 },
] as const;

/** Which wire pieces carry current for a bridge state (for highlighting). */
function liveParts(state: BridgeState, bridge: Bridge) {
    const on = (key: keyof Bridge) => bridge[key];
    if (state === "short") {
        return {
            short: true,
            left: on("hl") && on("ll"),
            right: on("hr") && on("lr"),
        };
    }
    return { short: false, left: false, right: false };
}

/** An H-bridge: four switches around a DC motor. Click a switch (or use the buttons) to flip it. */
export function BridgeSchematic({
    bridge,
    state,
    onToggle,
    label,
    names,
}: {
    bridge: Bridge;
    state: BridgeState;
    onToggle?: (key: keyof Bridge) => void;
    label: string;
    names: Record<keyof Bridge, string>;
}) {
    const live = liveParts(state, bridge);
    const flow = state === "forward" ? "forward" : state === "reverse" ? "reverse" : null;
    const supplyLive = flow ? "on" : undefined;
    return (
        <svg
            viewBox="0 0 340 250"
            role="img"
            aria-label={label}
            className="gm-inset mx-auto block h-auto w-full max-w-md">
            <g aria-hidden="true">
                <text x={170} y={16} textAnchor="middle" className="fill-gm-ink-soft text-[12px] font-bold">
                    + V
                </text>
                <Wire d="M80 24 H260" live={live.short ? "short" : supplyLive} />
                <Wire d="M80 24 V40" live={live.left ? "short" : flow === "forward" ? "on" : undefined} />
                <Wire d="M260 24 V40" live={live.right ? "short" : flow === "reverse" ? "on" : undefined} />
                <Wire d="M80 92 V120" live={live.left ? "short" : flow === "forward" ? "on" : undefined} />
                <Wire d="M80 120 V148" live={live.left ? "short" : flow === "reverse" ? "on" : undefined} />
                <Wire d="M260 92 V120" live={live.right ? "short" : flow === "reverse" ? "on" : undefined} />
                <Wire d="M260 120 V148" live={live.right ? "short" : flow === "forward" ? "on" : undefined} />
                <Wire d="M80 120 H146" live={flow ? "on" : undefined} />
                <Wire d="M194 120 H260" live={flow ? "on" : undefined} />
                <Wire d="M80 200 V226" live={live.left ? "short" : flow === "reverse" ? "on" : undefined} />
                <Wire d="M260 200 V226" live={live.right ? "short" : flow === "forward" ? "on" : undefined} />
                <Wire d="M80 226 H260" live={live.short ? "short" : supplyLive} />
                <Ground x={170} y={232} />
                <text x={64} y={124} textAnchor="end" className="fill-gm-ink-dim text-[12px] font-bold">
                    A
                </text>
                <text x={276} y={124} className="fill-gm-ink-dim text-[12px] font-bold">
                    B
                </text>
                <circle
                    cx={170}
                    cy={120}
                    r={24}
                    className={`fill-gm-deep ${flow ? "stroke-gm-lime" : state === "brake" ? "stroke-gm-coral" : "stroke-gm-cyan"}`}
                    strokeWidth={3}
                />
                <text x={170} y={126} textAnchor="middle" className="fill-gm-ink text-[17px] font-bold">
                    M
                </text>
                {flow && (
                    <path
                        d={flow === "forward" ? "M152 92 A28 28 0 0 1 188 92" : "M188 92 A28 28 0 0 0 152 92"}
                        fill="none"
                        className="stroke-gm-lime"
                        strokeWidth={2.5}
                        markerEnd="url(#bridge-arrow)"
                    />
                )}
                <defs>
                    <marker
                        id="bridge-arrow"
                        viewBox="0 0 10 10"
                        refX="6"
                        refY="5"
                        markerWidth="6"
                        markerHeight="6"
                        orient="auto">
                        <path d="M0 0 L10 5 L0 10 z" className="fill-gm-lime" />
                    </marker>
                </defs>
                {state === "short" && (
                    <text x={170} y={178} textAnchor="middle" className="fill-gm-coral text-[14px] font-bold">
                        ⚡
                    </text>
                )}
            </g>
            {SWITCHES.map(sw => {
                const closed = bridge[sw.key];
                const mid = (sw.y1 + sw.y2) / 2;
                return (
                    <g
                        key={sw.key}
                        onClick={onToggle ? () => onToggle(sw.key) : undefined}
                        className={onToggle ? "cursor-pointer" : undefined}
                        aria-hidden="true">
                        <rect x={sw.x - 26} y={sw.y1} width={52} height={sw.y2 - sw.y1} fill="transparent" />
                        <circle cx={sw.x} cy={sw.y1} r={3.5} className="fill-gm-ink" />
                        <circle cx={sw.x} cy={sw.y2} r={3.5} className="fill-gm-ink" />
                        <line
                            x1={sw.x}
                            y1={sw.y2}
                            x2={closed ? sw.x : sw.x + 20}
                            y2={closed ? sw.y1 : sw.y1 + 8}
                            className={closed ? "stroke-gm-cyan" : "stroke-gm-ink-dim"}
                            strokeWidth={4}
                            strokeLinecap="round"
                        />
                        <text
                            x={sw.x < 170 ? sw.x - 14 : sw.x + 14}
                            y={mid + 4}
                            textAnchor={sw.x < 170 ? "end" : "start"}
                            className={`text-[12px] font-bold ${closed ? "fill-gm-cyan" : "fill-gm-ink-dim"}`}>
                            {/* Only "S1" in the drawing: the full name ("S1 high left") does not fit beside the switch; the buttons carry it. */}
                            {names[sw.key].split(" ")[0]}
                        </text>
                    </g>
                );
            })}
        </svg>
    );
}
