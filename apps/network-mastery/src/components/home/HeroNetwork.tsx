"use client";

import { useEffect, useState } from "react";

import { DeviceGlyph } from "~/components/net/TopologyDiagram";
import { useI18n } from "~/contexts/LanguageContext";
import type { DeviceKind } from "~/lib/net/model";

const NODES: readonly { id: string; kind: DeviceKind; x: number; y: number; ip?: string }[] = [
    { id: "PC1", kind: "pc", x: 70, y: 250, ip: "10.1.0.10" },
    { id: "SW1", kind: "switch", x: 170, y: 150 },
    { id: "R1", kind: "router", x: 290, y: 90 },
    { id: "R2", kind: "router", x: 410, y: 150 },
    { id: "WEB", kind: "server", x: 500, y: 250, ip: "10.2.0.80" },
];

const PATH = "M70 250 L170 150 L290 90 L410 150 L500 250";
const BACK = "M500 250 L410 150 L290 90 L170 150 L70 250";

const LINES = [
    "C:\\> ping 10.2.0.80",
    "",
    "Pinging 10.2.0.80 with 32 bytes of data:",
    "Reply from 10.2.0.80: bytes=32 time<1ms TTL=126",
    "Reply from 10.2.0.80: bytes=32 time<1ms TTL=126",
    "Reply from 10.2.0.80: bytes=32 time<1ms TTL=126",
];

/** The home hero: a packet crossing a small network and its reply, next to the ping that sent it. */
export function HeroNetwork() {
    const { t } = useI18n();
    const [shown, setShown] = useState(LINES.length);

    // Reveal the transcript line by line in step with the packets (skipped with reduced motion).
    useEffect(() => {
        if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
        setShown(1);
        const timer = window.setInterval(() => setShown(count => (count >= LINES.length + 2 ? 1 : count + 1)), 1100);
        return () => window.clearInterval(timer);
    }, []);

    return (
        <figure className="mx-auto grid w-full max-w-[36rem] gap-3">
            <div className="gm-panel overflow-hidden p-3 sm:p-4">
                <svg viewBox="0 0 570 336" role="img" aria-label={t("home.heroLabel")} className="block h-auto w-full">
                    <defs>
                        <filter id="hero-glow" x="-50%" y="-50%" width="200%" height="200%">
                            <feGaussianBlur stdDeviation="4" />
                        </filter>
                    </defs>
                    <path d={PATH} fill="none" strokeWidth={5} strokeLinecap="round" strokeLinejoin="round" className="stroke-gm-line" />
                    <path
                        d={PATH}
                        fill="none"
                        strokeWidth={2}
                        strokeDasharray="2 12"
                        strokeLinecap="round"
                        className="stroke-gm-cyan opacity-60"
                    />
                    {NODES.map(node => (
                        <g key={node.id}>
                            <circle cx={node.x} cy={node.y} r={34} strokeWidth={2.5} className="fill-gm-night stroke-gm-line" />
                            <g
                                transform={`translate(${node.x - 16} ${node.y - 16}) scale(1.333)`}
                                className={node.kind === "router" ? "text-gm-grape-hi" : node.kind === "switch" ? "text-gm-cyan" : node.kind === "server" ? "text-gm-gold" : "text-gm-ink-soft"}>
                                <DeviceGlyph kind={node.kind} />
                            </g>
                            <text x={node.x} y={node.y + 54} textAnchor="middle" className="fill-gm-ink font-[family-name:var(--font-code)] text-[15px] font-bold">
                                {node.id}
                            </text>
                            {node.ip && (
                                <text x={node.x} y={node.y + 72} textAnchor="middle" className="fill-gm-ink-dim font-[family-name:var(--font-code)] text-[12px]">
                                    {node.ip}
                                </text>
                            )}
                        </g>
                    ))}
                    <g className="motion-reduce:hidden">
                        <circle r={9} className="fill-gm-cyan" filter="url(#hero-glow)">
                            <animateMotion dur="4.4s" repeatCount="indefinite" path={PATH} keyPoints="0;1;1" keyTimes="0;0.45;1" calcMode="linear" />
                            <animate attributeName="opacity" values="1;1;0;0" keyTimes="0;0.45;0.46;1" dur="4.4s" repeatCount="indefinite" />
                        </circle>
                        <circle r={5.5} className="fill-gm-cyan">
                            <animateMotion dur="4.4s" repeatCount="indefinite" path={PATH} keyPoints="0;1;1" keyTimes="0;0.45;1" calcMode="linear" />
                            <animate attributeName="opacity" values="1;1;0;0" keyTimes="0;0.45;0.46;1" dur="4.4s" repeatCount="indefinite" />
                        </circle>
                        <circle r={9} className="fill-gm-lime" filter="url(#hero-glow)">
                            <animateMotion dur="4.4s" repeatCount="indefinite" path={BACK} keyPoints="0;0;1" keyTimes="0;0.5;0.95" calcMode="linear" />
                            <animate attributeName="opacity" values="0;0;1;1;0" keyTimes="0;0.49;0.5;0.95;1" dur="4.4s" repeatCount="indefinite" />
                        </circle>
                        <circle r={5.5} className="fill-gm-lime">
                            <animateMotion dur="4.4s" repeatCount="indefinite" path={BACK} keyPoints="0;0;1" keyTimes="0;0.5;0.95" calcMode="linear" />
                            <animate attributeName="opacity" values="0;0;1;1;0" keyTimes="0;0.49;0.5;0.95;1" dur="4.4s" repeatCount="indefinite" />
                        </circle>
                    </g>
                </svg>
            </div>
            <div dir="ltr" className="border-gm-line bg-gm-void rounded-[0.9rem] border-2 overflow-x-auto px-3 py-3 font-[family-name:var(--font-code)] text-[0.66rem] leading-[1.5] sm:px-4 sm:text-[0.84rem]" aria-hidden="true">
                {LINES.map((line, index) => (
                    <div
                        key={index}
                        className={`whitespace-pre ${index < shown ? "" : "invisible"} ${
                            index === 0 ? "text-gm-ink" : line.startsWith("Reply") ? "text-gm-lime" : "text-gm-ink-soft"
                        }`}>
                        {line || "\u00a0"}
                    </div>
                ))}
            </div>
            <figcaption className="text-gm-ink-dim text-center text-sm lg:text-start">{t("home.heroHint")}</figcaption>
        </figure>
    );
}
