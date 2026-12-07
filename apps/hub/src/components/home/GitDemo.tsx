"use client";

import type { CSSProperties } from "react";

import { useAttractLoop } from "./useAttractLoop";

/** Times in ms from the start of a loop. */
const at = (ms: number, extra: Record<string, string | number> = {}) =>
    ({ "--at": `${ms}ms`, ...extra }) as CSSProperties;
const typed = (ms: number, chars: number) => at(ms, { "--steps": chars, "--dur": `${Math.max(500, chars * 38)}ms` });

const LINES = [
    { cmd: "git switch -c feature", out: "Switched to a new branch 'feature'", tone: "text-gm-ink-dim", start: 0 },
    { cmd: 'git commit -m "Add login"', out: "[feature 3f9a2c1] Add login", tone: "text-gm-lime", start: 1700 },
    {
        cmd: "git switch main && git merge feature",
        out: "Merge made by the 'ort' strategy.",
        tone: "text-gm-lime",
        start: 3400,
    },
];

/**
 * Git Mastery's attract mode: three commands in a terminal and the commit graph growing with them.
 * Decorative; the cabinet's text says what the game is.
 */
export function GitDemo() {
    const ref = useAttractLoop<HTMLDivElement>(9000);
    return (
        <div ref={ref} aria-hidden="true" className="gm-inset overflow-hidden">
            <div className="border-gm-line bg-gm-deep flex items-center gap-2 border-b-2 px-3 py-2">
                <span className="bg-gm-lime h-2 w-2 rounded-full" />
                <span className="font-code text-gm-ink-dim text-[0.7rem]">~/intro/level-7</span>
            </div>
            <div className="grid gap-3 p-3 sm:grid-cols-[1fr_9.5rem] sm:items-center">
                <div className="font-code min-h-[9.5rem] text-[0.75rem] leading-relaxed">
                    {LINES.map(line => (
                        <div key={line.cmd} className="mb-1.5">
                            <div className="flex gap-2 whitespace-nowrap">
                                <span className="text-gm-lime">$</span>
                                <span
                                    className="demo-type text-gm-ink inline-block overflow-hidden"
                                    style={typed(line.start, line.cmd.length)}>
                                    {line.cmd}
                                </span>
                            </div>
                            <div
                                className={`demo-show ps-4 ${line.tone}`}
                                style={at(line.start + line.cmd.length * 38 + 350)}>
                                {line.out}
                            </div>
                        </div>
                    ))}
                </div>

                <svg
                    viewBox="0 0 152 92"
                    className="h-auto w-full max-w-[13rem] justify-self-center"
                    role="presentation">
                    {/* main */}
                    <line
                        x1="10"
                        y1="64"
                        x2="142"
                        y2="64"
                        className="stroke-gm-grape-hi"
                        strokeWidth="4"
                        strokeLinecap="round"
                    />
                    {/* feature: leaves main after the second commit, comes back for the merge */}
                    <path
                        d="M48 64 C 62 64, 62 26, 78 26 L 98 26"
                        pathLength={1}
                        fill="none"
                        className="demo-draw stroke-gm-cyan"
                        strokeWidth="4"
                        strokeLinecap="round"
                        style={at(900)}
                    />
                    <path
                        d="M98 26 C 114 26, 114 64, 128 64"
                        pathLength={1}
                        fill="none"
                        className="demo-draw stroke-gm-cyan"
                        strokeWidth="4"
                        strokeLinecap="round"
                        style={at(4700)}
                    />
                    <circle cx="16" cy="64" r="7" className="fill-gm-night stroke-gm-grape-hi" strokeWidth="3" />
                    <circle cx="48" cy="64" r="7" className="fill-gm-night stroke-gm-grape-hi" strokeWidth="3" />
                    <circle
                        cx="98"
                        cy="26"
                        r="7"
                        className="demo-grow fill-gm-night stroke-gm-cyan"
                        strokeWidth="3"
                        style={at(2900)}
                    />
                    <circle
                        cx="128"
                        cy="64"
                        r="8"
                        className="demo-grow fill-gm-lime stroke-gm-lime-edge"
                        strokeWidth="3"
                        style={at(5100)}
                    />
                    <text x="16" y="86" className="fill-gm-ink-dim font-code" fontSize="9">
                        main
                    </text>
                    <text x="72" y="12" className="demo-show fill-gm-ink-dim font-code" fontSize="9" style={at(900)}>
                        feature
                    </text>
                    {/* HEAD rides along: on main, then feature, then the merge */}
                    <g className="demo-show" style={at(5100)}>
                        <rect x="112" y="78" width="32" height="13" rx="3" className="fill-gm-lime" />
                        <text
                            x="128"
                            y="88"
                            textAnchor="middle"
                            className="fill-gm-void font-code"
                            fontSize="8"
                            fontWeight="700">
                            HEAD
                        </text>
                    </g>
                </svg>
            </div>
        </div>
    );
}
