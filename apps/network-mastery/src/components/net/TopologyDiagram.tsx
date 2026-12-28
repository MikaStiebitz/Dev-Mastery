"use client";

import { textIn } from "@mastery/i18n/text";
import { useEffect, useId, useRef, useState } from "react";

import { useI18n } from "~/contexts/LanguageContext";
import { shortInterface, type DeviceKind, type DeviceSpec } from "~/lib/net/model";
import type { Network } from "~/lib/net/network";
import { analyze } from "~/lib/net/sim";

/** How one end of a cable shows: its port LED. */
type Led = "up" | "down" | "blocked";

/** Extra marks a caller can put on ports (the STP exercise). */
export type PortMark = "picked" | "right" | "wrong";

const SCALE = 10;

/** Screen pixels per diagram unit: never so small that port names turn unreadable, never blown up. */
const MIN_ZOOM = 0.62;
const MAX_ZOOM = 0.9;

/**
 * The network as a diagram: devices with their names, cables with port names at both ends and a
 * status LED per port (green up, red down, amber blocked by spanning tree). Devices can be clicked
 * to open their console. Purely derived from the network, so it follows every command.
 *
 * A wide network on a narrow screen scrolls sideways instead of shrinking to nothing, and a small
 * one keeps its natural size. Screen readers get the cabling as a list.
 */
export function TopologyDiagram({
    network,
    version,
    selected,
    onSelect,
    showStp = true,
    portMarks,
    onPort,
    bridgeInfo,
    className = "",
}: {
    network: Network;
    /** The network's version: the diagram re-reads it when this changes. */
    version?: number;
    selected?: string;
    onSelect?: (device: string) => void;
    /** Amber LEDs for ports spanning tree blocks (off when that is the question). */
    showStp?: boolean;
    portMarks?: Readonly<Record<string, PortMark>>;
    onPort?: (device: string, port: string) => void;
    /** A second label line per device, e.g. its bridge ID. */
    bridgeInfo?: Readonly<Record<string, string>>;
    className?: string;
}) {
    const { t, language } = useI18n();
    const titleId = useId();
    void version;
    const analysis = analyze(network);
    const devices = network.topology.devices;

    const sides = new Map(devices.map(device => [device.id, labelSide(network, device.id)]));
    // A name beside its device needs room there: the drawing grows by the width of the text.
    const reach = (device: DeviceSpec, side: "left" | "right") => {
        if (sides.get(device.id) !== side) return 0;
        const info = bridgeInfo?.[device.id] ?? textIn(device.label ?? "", language);
        return Math.max(0, 50 + Math.max(network.name(device.id).length * 10.5, info.length * 7.5) - 82);
    };
    const ys = devices.map(device => device.y * SCALE);
    const pad = 70;
    const minX = Math.min(...devices.map(device => device.x * SCALE - reach(device, "left"))) - pad - 20;
    const maxX = Math.max(...devices.map(device => device.x * SCALE + reach(device, "right"))) + pad + 20;
    const minY = Math.min(...ys) - pad - (bridgeInfo ? 24 : 0);
    const maxY = Math.max(...ys) + pad + (bridgeInfo ? 34 : 18);

    const blocked = new Set<string>();
    if (showStp) {
        for (const [device, bridges] of analysis.stp) {
            for (const bridge of bridges.values()) {
                for (const port of bridge.ports) {
                    if (port.state !== "BLK") continue;
                    // A blocked port channel blocks every cable in it.
                    for (const name of port.members ?? [port.port]) blocked.add(`${device}|${name}`);
                }
            }
        }
    }

    const ledOf = (device: string, port: string): Led => {
        const status = analysis.ports.get(`${device}|${port}`);
        if (!status || status.state !== "up" || !status.protocol) return "down";
        if (blocked.has(`${device}|${port}`)) return "blocked";
        return "up";
    };

    const byId = new Map(devices.map(device => [device.id, device]));
    const width = maxX - minX;
    const interactive = Boolean(onSelect ?? onPort);
    const label = t("topo.label", { devices: devices.map(device => network.name(device.id)).join(", ") });

    // On a narrow screen the diagram is wider than its frame: start in the middle, not at the left edge.
    const frame = useRef<HTMLDivElement>(null);
    const [wide, setWide] = useState(false);
    const focusX = selected && byId.has(selected) ? byId.get(selected)!.x * SCALE : (minX + maxX) / 2;
    useEffect(() => {
        const element = frame.current;
        if (!element) return;
        const fit = () => setWide(element.scrollWidth > element.clientWidth + 1);
        fit();
        // Bring the chosen device (or the middle) into view instead of starting at the left edge.
        const room = element.scrollWidth - element.clientWidth;
        if (room > 0)
            element.scrollLeft = Math.max(
                0,
                Math.min(room, ((focusX - minX) / width) * element.scrollWidth - element.clientWidth / 2),
            );
        window.addEventListener("resize", fit);
        return () => window.removeEventListener("resize", fit);
    }, [network, focusX, minX, width]);

    return (
        <div className={className}>
            {/* contain-inline-size: the frame takes the width it is given, however wide the drawing inside wants to be. */}
            <div
                ref={frame}
                dir="ltr"
                role={wide ? "group" : undefined}
                aria-label={wide ? t("topo.pan") : undefined}
                tabIndex={wide ? 0 : undefined}
                className="gm-scroll focus-visible:outline-gm-cyan overflow-x-auto rounded-lg contain-inline-size focus-visible:outline-2">
                {/* An image with buttons inside hides the buttons from screen readers: a clickable diagram is a group. */}
                <svg
                    viewBox={`${minX} ${minY} ${width} ${maxY - minY}`}
                    role={interactive ? "group" : "img"}
                    aria-label={interactive ? label : undefined}
                    aria-labelledby={interactive ? undefined : titleId}
                    aria-describedby={`${titleId}-cables`}
                    style={{
                        minWidth: `${Math.round(width * MIN_ZOOM)}px`,
                        maxWidth: `${Math.round(width * MAX_ZOOM)}px`,
                    }}
                    className="mx-auto block h-auto w-full select-none">
                    {!interactive && <title id={titleId}>{label}</title>}
                    {network.topology.links.map(link => {
                        const a = byId.get(link.a[0])!;
                        const b = byId.get(link.b[0])!;
                        const ax = a.x * SCALE;
                        const ay = a.y * SCALE;
                        const bx = b.x * SCALE;
                        const by = b.y * SCALE;
                        const ledA = ledOf(link.a[0], link.a[1]);
                        const ledB = ledOf(link.b[0], link.b[1]);
                        const down = ledA === "down" || ledB === "down";
                        return (
                            <g key={`${link.a.join("|")}-${link.b.join("|")}`}>
                                <line
                                    x1={ax}
                                    y1={ay}
                                    x2={bx}
                                    y2={by}
                                    strokeWidth={4}
                                    strokeDasharray={down ? "10 9" : undefined}
                                    className={down ? "stroke-gm-line" : "stroke-gm-ink-dim"}
                                />
                                <PortEnd
                                    device={link.a[0]}
                                    port={link.a[1]}
                                    from={[ax, ay]}
                                    to={[bx, by]}
                                    led={ledA}
                                    mark={portMarks?.[`${link.a[0]}|${link.a[1]}`]}
                                    onPort={onPort}
                                />
                                <PortEnd
                                    device={link.b[0]}
                                    port={link.b[1]}
                                    from={[bx, by]}
                                    to={[ax, ay]}
                                    led={ledB}
                                    mark={portMarks?.[`${link.b[0]}|${link.b[1]}`]}
                                    onPort={onPort}
                                />
                            </g>
                        );
                    })}
                    {devices.map(device => (
                        <DeviceNode
                            key={device.id}
                            spec={device}
                            name={network.name(device.id)}
                            info={bridgeInfo?.[device.id]}
                            infoAbove={cablesBelow(network, device.id)}
                            side={sides.get(device.id) ?? "below"}
                            selected={selected === device.id}
                            onSelect={onSelect && device.kind !== "cloud" ? () => onSelect(device.id) : undefined}
                        />
                    ))}
                </svg>
                <ul id={`${titleId}-cables`} className="sr-only">
                    {network.topology.links.map(link => {
                        const ledA = ledOf(link.a[0], link.a[1]);
                        const ledB = ledOf(link.b[0], link.b[1]);
                        const state =
                            ledA === "down" || ledB === "down"
                                ? "down"
                                : ledA === "blocked" || ledB === "blocked"
                                  ? "blocked"
                                  : "up";
                        return (
                            <li key={`${link.a.join("|")}-${link.b.join("|")}`}>
                                {t("topo.cable", {
                                    a: network.name(link.a[0]),
                                    portA: shortInterface(link.a[1]),
                                    b: network.name(link.b[0]),
                                    portB: shortInterface(link.b[1]),
                                    state: t(`topo.state.${state}`),
                                })}
                            </li>
                        );
                    })}
                </ul>
            </div>
            {wide && <p className="text-gm-ink-dim px-2 pt-1 text-xs">{t("topo.pan")}</p>}
        </div>
    );
}

function PortEnd({
    device,
    port,
    from,
    to,
    led,
    mark,
    onPort,
}: {
    device: string;
    port: string;
    from: readonly [number, number];
    to: readonly [number, number];
    led: Led;
    mark?: PortMark;
    onPort?: (device: string, port: string) => void;
}) {
    const { t } = useI18n();
    const dx = to[0] - from[0];
    const dy = to[1] - from[1];
    const length = Math.hypot(dx, dy) || 1;
    const ux = dx / length;
    const uy = dy / length;
    // LED just outside the device icon, the label a bit further along the cable.
    const ledAt = [from[0] + ux * 46, from[1] + uy * 46] as const;
    const along = Math.min(100, length * 0.36);
    const labelAt = [from[0] + ux * along, from[1] + uy * along] as const;
    // Push the label off the cable, to the side with more room.
    const nx = -uy;
    const ny = ux;
    const side = ny < 0 || (ny === 0 && nx > 0) ? -1 : 1;
    const lx = labelAt[0] + nx * 17 * side;
    const ly = labelAt[1] + ny * 17 * side;
    const text = shortInterface(port);
    const width = text.length * 8.6 + 10;
    const ledClass = led === "up" ? "fill-gm-lime" : led === "blocked" ? "fill-gm-gold" : "fill-gm-coral";
    const markClass =
        mark === "right"
            ? "stroke-gm-lime"
            : mark === "wrong"
              ? "stroke-gm-coral"
              : mark === "picked"
                ? "stroke-gm-cyan"
                : "";
    const label = (
        <>
            <rect
                x={lx - width / 2}
                y={ly - 11}
                width={width}
                height={22}
                rx={6}
                strokeWidth={mark ? 3 : 1.5}
                className={`fill-gm-night ${mark ? markClass : "stroke-gm-line"}`}
            />
            <text
                x={lx}
                y={ly + 4.5}
                textAnchor="middle"
                className="fill-gm-ink-soft font-[family-name:var(--font-code)] text-[13px] font-semibold">
                {text}
            </text>
        </>
    );
    return (
        <g>
            <circle cx={ledAt[0]} cy={ledAt[1]} r={6} className={`${ledClass} stroke-gm-void`} strokeWidth={2} />
            {onPort ? (
                <g
                    role="button"
                    tabIndex={0}
                    aria-label={t("topo.port", { device, port: text })}
                    className="focus-visible:[&>rect]:stroke-gm-cyan cursor-pointer outline-none"
                    onClick={() => onPort(device, port)}
                    onKeyDown={event => {
                        if (event.key === "Enter" || event.key === " ") {
                            event.preventDefault();
                            onPort(device, port);
                        }
                    }}>
                    <rect x={lx - width / 2 - 8} y={ly - 18} width={width + 16} height={36} fill="transparent" />
                    {label}
                </g>
            ) : (
                label
            )}
        </g>
    );
}

/** Whether a cable leaves this device steeply downwards (its port label then sits below the device). */
function cablesBelow(network: Network, device: string): boolean {
    const here = network.spec(device);
    return network.topology.links.some(link => {
        const other = link.a[0] === device ? link.b[0] : link.b[0] === device ? link.a[0] : null;
        if (!other) return false;
        const there = network.spec(other);
        const dx = there.x - here.x;
        const dy = there.y - here.y;
        return dy > 0 && dy > Math.abs(dx) * 0.5;
    });
}

/**
 * Where a device's name goes. Below is the rule; a cable that leaves straight down runs through
 * that spot, so the name then moves beside the device, to the side without a cable.
 */
function labelSide(network: Network, device: string): "below" | "left" | "right" {
    const here = network.spec(device);
    const cables = network.topology.links.flatMap(link => {
        const other = link.a[0] === device ? link.b[0] : link.b[0] === device ? link.a[0] : null;
        if (!other) return [];
        const there = network.spec(other);
        return [[there.x - here.x, there.y - here.y] as const];
    });
    if (!cables.some(([dx, dy]) => dy > 0 && Math.abs(dx) < dy * 0.6)) return "below";
    if (!cables.some(([dx, dy]) => dx > 0 && Math.abs(dy) < dx * 0.6)) return "right";
    if (!cables.some(([dx, dy]) => dx < 0 && Math.abs(dy) < -dx * 0.6)) return "left";
    return "below";
}

function DeviceNode({
    spec,
    name,
    info,
    infoAbove,
    side,
    selected,
    onSelect,
}: {
    spec: DeviceSpec;
    name: string;
    info?: string;
    /** Cables leave downwards, where their port labels sit: put the info line above the device. */
    infoAbove?: boolean;
    side: "below" | "left" | "right";
    selected: boolean;
    onSelect?: () => void;
}) {
    const { t, language } = useI18n();
    const x = spec.x * SCALE;
    const y = spec.y * SCALE;
    const beside = side !== "below";
    const second = info ?? textIn(spec.label ?? "", language);
    const textX = side === "right" ? x + 50 : side === "left" ? x - 50 : x;
    const anchor = side === "right" ? "start" : side === "left" ? "end" : "middle";
    const body = (
        <>
            <circle
                cx={x}
                cy={y}
                r={38}
                strokeWidth={selected ? 4 : 2.5}
                className={`${selected ? "stroke-gm-cyan fill-gm-deep" : "stroke-gm-line fill-gm-night"} transition-colors`}
            />
            <g transform={`translate(${x - 18} ${y - 18}) scale(1.5)`} className={kindColor(spec.kind)}>
                <DeviceGlyph kind={spec.kind} />
            </g>
            <text
                x={textX}
                y={beside ? y + (second ? -3 : 6) : y + 60}
                textAnchor={anchor}
                className="fill-gm-ink font-[family-name:var(--font-code)] text-[17px] font-bold">
                {name}
            </text>
            {second && (
                <text
                    x={textX}
                    y={beside ? y + 16 : info && infoAbove ? y - 52 : y + 80}
                    textAnchor={anchor}
                    className="fill-gm-ink-dim text-[13px] font-semibold">
                    {second}
                </text>
            )}
        </>
    );
    if (!onSelect) return <g>{body}</g>;
    return (
        <g
            role="button"
            tabIndex={0}
            aria-pressed={selected}
            aria-label={t("topo.open", { device: name })}
            className="focus-visible:[&>circle]:stroke-gm-cyan hover:[&>circle]:stroke-gm-grape-hi cursor-pointer outline-none"
            onClick={onSelect}
            onKeyDown={event => {
                if (event.key === "Enter" || event.key === " ") {
                    event.preventDefault();
                    onSelect();
                }
            }}>
            {body}
        </g>
    );
}

function kindColor(kind: DeviceKind): string {
    switch (kind) {
        case "router":
            return "text-gm-grape-hi";
        case "switch":
        case "l3switch":
            return "text-gm-cyan";
        case "server":
            return "text-gm-gold";
        case "cloud":
            return "text-gm-ink-dim";
        default:
            return "text-gm-ink-soft";
    }
}

/** A 24-unit glyph per device kind, drawn in currentColor. */
export function DeviceGlyph({ kind }: { kind: DeviceKind }) {
    const stroke = {
        fill: "none",
        stroke: "currentColor",
        strokeWidth: 2,
        strokeLinecap: "round",
        strokeLinejoin: "round",
    } as const;
    switch (kind) {
        case "router":
            return (
                <g {...stroke}>
                    <circle cx={12} cy={12} r={10} />
                    <path d="M12 4.5v6M9.5 7 12 4.5 14.5 7M12 19.5v-6M9.5 17l2.5 2.5 2.5-2.5M4.5 12h6M7 9.5 4.5 12 7 14.5M19.5 12h-6M17 9.5l2.5 2.5-2.5 2.5" />
                </g>
            );
        case "switch":
        case "l3switch":
            return (
                <g {...stroke}>
                    <rect x={1.5} y={5} width={21} height={14} rx={3} />
                    <path d="M6 10h11M14.5 7.5 17 10l-2.5 2.5M18 14H7M9.5 11.5 7 14l2.5 2.5" />
                    {kind === "l3switch" && <circle cx={20.5} cy={5} r={2.6} fill="currentColor" />}
                </g>
            );
        case "server":
            return (
                <g {...stroke}>
                    <rect x={4} y={2} width={16} height={20} rx={2.5} />
                    <path d="M4 9h16M4 15.5h16" />
                    <circle cx={8} cy={5.5} r={0.6} fill="currentColor" />
                    <circle cx={8} cy={12.2} r={0.6} fill="currentColor" />
                    <circle cx={8} cy={18.8} r={0.6} fill="currentColor" />
                </g>
            );
        case "cloud":
            return (
                <g {...stroke}>
                    <path d="M7 18.5h10.5a4.5 4.5 0 0 0 .6-8.96A6 6 0 0 0 6.6 8.6 5 5 0 0 0 7 18.5Z" />
                </g>
            );
        default:
            return (
                <g {...stroke}>
                    <rect x={2} y={3.5} width={20} height={13} rx={2} />
                    <path d="M8 20.5h8M12 16.5v4" />
                </g>
            );
    }
}
