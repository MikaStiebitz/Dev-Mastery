"use client";

import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";

/**
 * One picture per scene of stillWorthIt.ts. Each draws three states and moves between them:
 * `ok` before the agent acts, `broken` after it, `fixed` after the right move. Pictures hold code,
 * numbers and shapes only, so they need no translation and always read left to right. The keyframes
 * (`swi-*`) are in @mastery/ui/tokens.css.
 */

export type SceneState = "ok" | "broken" | "fixed";

type Picture = (props: { state: SceneState }) => ReactNode;

/** Every part moves to its new place instead of jumping there. */
const MOVES =
    "transition-all duration-700 [transition-timing-function:var(--ease-out-expo)] motion-reduce:transition-none";

const later = (ms: number): CSSProperties => ({ transitionDelay: `${ms}ms` });

/** Turns and scales around the middle of the shape itself. */
const OWN_CENTRE: CSSProperties = { transformBox: "fill-box", transformOrigin: "center" };

const tone = (state: SceneState) => (state === "broken" ? "coral" : state === "fixed" ? "lime" : "ink");

const STROKE = { ink: "stroke-gm-ink-soft", coral: "stroke-gm-coral", lime: "stroke-gm-lime" } as const;
const FILL = { ink: "fill-gm-ink", coral: "fill-gm-coral", lime: "fill-gm-lime" } as const;

function Canvas({ children, viewBox = "0 0 320 180" }: { children: ReactNode; viewBox?: string }) {
    return (
        <svg viewBox={viewBox} aria-hidden="true" className="font-code h-full w-full" fontSize="12">
            {children}
        </svg>
    );
}

/** Three commits fall off the branch and climb back. */
const Git: Picture = ({ state }) => {
    const lost = state === "broken";
    const head = lost ? -138 : 0;
    return (
        <Canvas>
            <line x1="24" y1="84" x2="158" y2="84" className="stroke-gm-grape-hi" strokeWidth="6" />
            <line
                x1="158"
                y1="84"
                x2="296"
                y2="84"
                pathLength={1}
                strokeDasharray="1"
                strokeWidth="6"
                strokeDashoffset={lost ? 1 : 0}
                className={`${MOVES} ${state === "fixed" ? "stroke-gm-lime" : "stroke-gm-grape-hi"}`}
            />
            {[24, 66, 112, 158].map(x => (
                <circle key={x} cx={x} cy="84" r="11" strokeWidth="4" className="fill-gm-night stroke-gm-grape-hi" />
            ))}
            {[204, 250, 296].map((x, index) => (
                <g
                    key={x}
                    className={MOVES}
                    style={{
                        ...OWN_CENTRE,
                        ...later(index * 110),
                        transform: lost
                            ? `translate(${index * 6 - 6}px, ${52 + index * 9}px) rotate(${40 + index * 25}deg)`
                            : "none",
                        opacity: lost ? 0.55 : 1,
                    }}>
                    <circle
                        cx={x}
                        cy="84"
                        r="11"
                        strokeWidth="4"
                        strokeDasharray={lost ? "4 4" : undefined}
                        className={`fill-gm-night ${lost ? "stroke-gm-coral" : state === "fixed" ? "stroke-gm-lime" : "stroke-gm-grape-hi"}`}
                    />
                </g>
            ))}
            <g className={MOVES} style={{ transform: `translateX(${head}px)` }}>
                <path d="M296 62 l-6 -8 h12 z" className={state === "fixed" ? "fill-gm-lime" : "fill-gm-gold"} />
                <rect
                    x="274"
                    y="32"
                    width="44"
                    height="22"
                    rx="6"
                    className={state === "fixed" ? "fill-gm-lime" : "fill-gm-gold"}
                />
                <text x="296" y="47" textAnchor="middle" fontWeight="700" className="fill-gm-void">
                    HEAD
                </text>
            </g>
        </Canvas>
    );
};

/** A number that rolls to its new value. */
function useRolling(target: number) {
    const [value, setValue] = useState(target);
    const from = useRef(target);
    useEffect(() => {
        const start = from.current;
        if (start === target) return;
        if (
            typeof requestAnimationFrame !== "function" ||
            window.matchMedia?.("(prefers-reduced-motion: reduce)").matches
        ) {
            from.current = target;
            setValue(target);
            return;
        }
        let frame = 0;
        let begun: number | undefined;
        const step = (time: number) => {
            begun ??= time;
            const done = Math.min(1, (time - begun) / 700);
            const next = Math.round(start + (target - start) * done);
            from.current = next;
            setValue(next);
            if (done < 1) frame = requestAnimationFrame(step);
        };
        frame = requestAnimationFrame(step);
        return () => cancelAnimationFrame(frame);
    }, [target]);
    return value;
}

/** The join repeats order rows, and the sum runs away. */
const Sql: Picture = ({ state }) => {
    const joined = state === "broken";
    const total = useRolling(joined ? 750 : 450);
    // id, amount, place without the join, place with it, is a copy the join made
    const rows = [
        [1, 100, 0, 0, false],
        [1, 100, 0, 1, true],
        [1, 100, 0, 2, true],
        [2, 250, 1, 3, false],
        [3, 100, 2, 4, false],
        [3, 100, 2, 5, true],
    ] as const;
    return (
        <Canvas>
            {rows.map(([id, amount, apart, together, copy], index) => (
                <g
                    key={index}
                    className={MOVES}
                    style={{
                        transform: `translate(${copy && !joined ? -18 : 0}px, ${(joined ? together : apart) * 26 + (joined ? 14 : 52)}px)`,
                        opacity: copy && !joined ? 0 : 1,
                        ...later(copy ? index * 60 : 0),
                    }}>
                    <rect
                        x="16"
                        width="150"
                        height="22"
                        rx="6"
                        strokeWidth="2"
                        className={`fill-gm-night ${copy ? "stroke-gm-coral" : state === "fixed" ? "stroke-gm-lime" : "stroke-gm-line"}`}
                    />
                    <text x="28" y="15" className={copy ? "fill-gm-coral" : "fill-gm-ink-dim"}>
                        #{id}
                    </text>
                    <text x="154" y="15" textAnchor="end" className={copy ? "fill-gm-coral" : "fill-gm-ink"}>
                        {amount}
                    </text>
                </g>
            ))}
            <text x="245" y="72" textAnchor="middle" fontSize="14" className="fill-gm-ink-dim">
                SUM
            </text>
            <text x="245" y="116" textAnchor="middle" fontSize="44" fontWeight="700" className={FILL[tone(state)]}>
                {total}
            </text>
        </Canvas>
    );
};

/** Every folder of the machine shakes before it goes. */
const Terminal: Picture = ({ state }) => (
    <Canvas>
        {["/bin", "/etc", "/home", "/lib", "/opt", "/srv", "/usr", "/var"].map((name, index) => {
            const x = 18 + (index % 4) * 74;
            const y = 30 + Math.floor(index / 4) * 68;
            const colour =
                state === "broken" ? "stroke-gm-coral" : state === "fixed" ? "stroke-gm-lime" : "stroke-gm-cyan";
            return (
                <g key={name} transform={`translate(${x} ${y})`}>
                    <g
                        className={
                            state === "broken" ? "motion-safe:animate-[swi-shake_0.45s_ease-in-out_infinite]" : ""
                        }
                        style={{ ...OWN_CENTRE, animationDelay: `${(index % 3) * -130}ms` }}>
                        <path
                            d="M2 8 v-4 a4 4 0 0 1 4 -4 h16 l7 8 h27 a4 4 0 0 1 4 4 v30 a4 4 0 0 1 -4 4 h-50 a4 4 0 0 1 -4 -4 z"
                            strokeWidth="2.5"
                            className={`${MOVES} ${colour} ${state === "broken" ? "fill-gm-coral/20" : "fill-gm-night"}`}
                        />
                        <text x="31" y="31" textAnchor="middle" className="fill-gm-ink">
                            {name}
                        </text>
                    </g>
                </g>
            );
        })}
    </Canvas>
);

/** A token and what it may do. */
const Api: Picture = ({ state }) => {
    const scopes = ["orders:read", "orders:write", "users:delete", "billing:*", "admin:*"];
    return (
        <Canvas>
            <g className={MOVES} style={{ ...OWN_CENTRE, transform: state === "broken" ? "scale(1.12)" : "none" }}>
                <circle cx="52" cy="90" r="24" fill="none" strokeWidth="9" className={STROKE[tone(state)]} />
                <path
                    d="M76 90 H128 M108 90 v16 M123 90 v12"
                    fill="none"
                    strokeWidth="9"
                    strokeLinecap="round"
                    className={STROKE[tone(state)]}
                />
            </g>
            {scopes.map((scope, index) => {
                const on = state === "broken" || index === 0;
                const colour = !on ? "stroke-gm-line" : state === "broken" ? "stroke-gm-coral" : "stroke-gm-lime";
                return (
                    <g key={scope} className={MOVES} style={{ opacity: on ? 1 : 0.4, ...later(index * 90) }}>
                        <line x1="134" y1="90" x2="172" y2={26 + index * 32} strokeWidth="2" className={colour} />
                        <rect
                            x="172"
                            y={14 + index * 32}
                            width="134"
                            height="24"
                            rx="12"
                            strokeWidth="2"
                            className={`fill-gm-night ${colour}`}
                        />
                        <text x="239" y={30 + index * 32} textAnchor="middle" className="fill-gm-ink">
                            {scope}
                        </text>
                    </g>
                );
            })}
        </Canvas>
    );
};

/** A button that is wider than the phone. */
const Frontend: Picture = ({ state }) => {
    const broken = state === "broken";
    return (
        <Canvas>
            <rect
                x="108"
                y="6"
                width="104"
                height="168"
                rx="18"
                strokeWidth="4"
                className="fill-gm-night stroke-gm-line"
            />
            <rect x="142" y="14" width="36" height="6" rx="3" className="fill-gm-line" />
            <rect x="122" y="34" width="76" height="34" rx="8" className="fill-gm-grape" />
            <rect x="122" y="80" width="64" height="8" rx="4" className="fill-gm-line" />
            <rect x="122" y="96" width="76" height="8" rx="4" className="fill-gm-line" />
            <rect
                x="122"
                y="124"
                width="76"
                height="30"
                rx="9"
                className={`${MOVES} ${broken ? "fill-gm-coral" : state === "fixed" ? "fill-gm-lime" : "fill-gm-cyan"}`}
                style={{
                    transformBox: "fill-box",
                    transformOrigin: "left",
                    transform: broken ? "scaleX(2.15)" : "none",
                }}
            />
            <path
                d="M132 139 h56"
                strokeWidth="5"
                strokeLinecap="round"
                className={`${MOVES} stroke-gm-void`}
                style={{ transform: broken ? "translateX(44px)" : "none" }}
            />
            <g className={MOVES} style={{ opacity: broken ? 1 : 0 }}>
                <line
                    x1="212"
                    y1="108"
                    x2="212"
                    y2="170"
                    strokeWidth="2"
                    strokeDasharray="5 5"
                    className="stroke-gm-coral"
                />
                <path d="M258 90 l18 30 h-36 z" className="fill-gm-coral/25 stroke-gm-coral" strokeWidth="2.5" />
                <path d="M258 101 v8 M258 114 v.5" strokeWidth="3" strokeLinecap="round" className="stroke-gm-coral" />
            </g>
        </Canvas>
    );
};

/** Three tests, one of which the empty list takes down. */
const Python: Picture = ({ state }) => (
    <Canvas>
        {["test_numbers", "test_one_item", "test_empty_list"].map((name, index) => {
            const fails = state === "broken" && index === 2;
            const passes = state === "fixed" || (state === "broken" && index < 2);
            const colour = fails ? "stroke-gm-coral" : passes ? "stroke-gm-lime" : "stroke-gm-line";
            return (
                <g key={name} transform={`translate(34 ${24 + index * 48})`}>
                    <g className={fails ? "motion-safe:animate-[swi-nope_0.5s_ease-in-out_2]" : ""}>
                        <rect
                            width="252"
                            height="36"
                            rx="10"
                            strokeWidth="2.5"
                            style={later(index * 140)}
                            className={`${MOVES} ${colour} ${fails ? "fill-gm-coral/20" : "fill-gm-night"}`}
                        />
                        <text x="48" y="23" fontSize="14" className="fill-gm-ink">
                            {name}
                        </text>
                        <path
                            d={fails ? "M19 12 l12 12 M31 12 l-12 12" : "M17 18 l6 6 l11 -12"}
                            fill="none"
                            strokeWidth="3.5"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            className={colour}
                        />
                    </g>
                </g>
            );
        })}
    </Canvas>
);

/** The value moves from `a` to `b`, or `b` only borrows it. */
const Rust: Picture = ({ state }) => {
    const moved = state === "broken";
    const box = (x: number, name: string, colour: string, dashed: boolean) => (
        <g>
            <rect
                x={x}
                y="58"
                width="112"
                height="72"
                rx="14"
                strokeWidth="3"
                strokeDasharray={dashed ? "7 6" : undefined}
                className={`${MOVES} fill-gm-night ${colour}`}
            />
            <text x={x + 56} y="154" textAnchor="middle" fontSize="18" fontWeight="700" className="fill-gm-ink">
                {name}
            </text>
        </g>
    );
    return (
        <Canvas>
            {box(30, "a", moved ? "stroke-gm-coral" : state === "fixed" ? "stroke-gm-lime" : "stroke-gm-cyan", moved)}
            {box(178, "b", state === "fixed" ? "stroke-gm-lime" : "stroke-gm-line", state === "ok")}
            <g className={MOVES} style={{ transform: moved ? "translateX(148px)" : "none" }}>
                <rect x="44" y="76" width="84" height="36" rx="10" className="fill-gm-gold" />
                <text x="86" y="99" textAnchor="middle" fontSize="13" fontWeight="700" className="fill-gm-void">
                    String
                </text>
            </g>
            <g className={MOVES} style={{ opacity: state === "fixed" ? 1 : 0 }}>
                <path d="M226 56 C 200 14, 120 14, 92 50" fill="none" strokeWidth="3.5" className="stroke-gm-lime" />
                <path d="M88 56 l1 -14 l11 7 z" className="fill-gm-lime" />
                <text x="234" y="100" textAnchor="middle" fontSize="28" fontWeight="700" className="fill-gm-lime">
                    &amp;a
                </text>
            </g>
            <text
                x="86"
                y="100"
                textAnchor="middle"
                fontSize="16"
                fontWeight="700"
                className={`${MOVES} fill-gm-coral`}
                style={{ opacity: moved ? 1 : 0 }}>
                E0382
            </text>
        </Canvas>
    );
};

/** The agent's diff takes the check out of the test, and everything is "green". */
const Agentic: Picture = ({ state }) => {
    const gone = state === "broken";
    const line = (y: number, text: string, removed: boolean) => (
        <g
            className={MOVES}
            style={{ transform: removed && gone ? "translateX(10px)" : "none", ...later(removed ? (y - 62) * 4 : 0) }}>
            <rect
                x="20"
                y={y}
                width="280"
                height="28"
                rx="6"
                className={`${MOVES} ${removed && gone ? "fill-gm-coral/25" : removed && state === "fixed" ? "fill-gm-lime/20" : "fill-gm-night"}`}
            />
            <text x="32" y={y + 19} fontSize="14" className={removed && gone ? "fill-gm-coral" : "fill-gm-ink"}>
                {removed && gone ? "−" : " "}
            </text>
            <text
                x="48"
                y={y + 19}
                fontSize="13"
                xmlSpace="preserve"
                className={removed && gone ? "fill-gm-coral" : "fill-gm-ink"}>
                {text}
            </text>
            <line
                x1="48"
                y1={y + 15}
                x2="276"
                y2={y + 15}
                pathLength={1}
                strokeDasharray="1"
                strokeDashoffset={removed && gone ? 0 : 1}
                strokeWidth="2"
                className={`${MOVES} stroke-gm-coral`}
            />
        </g>
    );
    return (
        <Canvas>
            {line(30, 'test("total", () => {', false)}
            {line(62, "  const sum = total(cart);", true)}
            {line(94, "  expect(sum).toBe(90);", true)}
            {line(126, "});", false)}
        </Canvas>
    );
};

/** A right triangle: the guess dashed past its end, then the squares that prove the answer. */
const Maths: Picture = ({ state }) => {
    const proof = state === "fixed";
    const square = (points: string, x: number, y: number, label: string, colour: string, ms: number) => (
        <g
            className={MOVES}
            style={{ ...OWN_CENTRE, ...later(ms), opacity: proof ? 1 : 0, transform: proof ? "none" : "scale(0.3)" }}>
            <polygon points={points} strokeWidth="2" className={colour} />
            <text x={x} y={y} textAnchor="middle" fontSize="13" fontWeight="700" className="fill-gm-ink">
                {label}
            </text>
        </g>
    );
    return (
        <Canvas viewBox="28 -12 224 192">
            {/* Close up on the triangle; the proof steps back to make room for the squares. */}
            <g className={MOVES} style={{ transformOrigin: "142px 84px", transform: proof ? "none" : "scale(1.55)" }}>
                {square("110,108 174,108 174,172 110,172", 142, 145, "16", "fill-gm-cyan/25 stroke-gm-cyan", 0)}
                {square("62,60 110,60 110,108 62,108", 86, 89, "9", "fill-gm-grape/50 stroke-gm-grape-hi", 180)}
                {square("110,60 158,-4 222,44 174,108", 166, 56, "25", "fill-gm-lime/20 stroke-gm-lime", 420)}
                <polygon
                    points="110,60 110,108 174,108"
                    fill="none"
                    strokeWidth="4"
                    strokeLinejoin="round"
                    className="stroke-gm-ink"
                />
                <path d="M110 98 h10 v10" fill="none" strokeWidth="2" className="stroke-gm-ink-dim" />
                <g className={MOVES} style={{ opacity: proof ? 0 : 1 }}>
                    <text x="98" y="89" textAnchor="middle" className="fill-gm-ink">
                        3
                    </text>
                    <text x="142" y="126" textAnchor="middle" className="fill-gm-ink">
                        4
                    </text>
                    <text
                        x="162"
                        y="70"
                        textAnchor="middle"
                        fontSize="26"
                        fontWeight="700"
                        className={state === "broken" ? "fill-gm-coral" : "fill-gm-ink-dim"}>
                        {state === "broken" ? "7?" : "c"}
                    </text>
                </g>
                <line
                    x1="110"
                    y1="60"
                    x2="199.6"
                    y2="127.2"
                    strokeWidth="4"
                    strokeDasharray="7 6"
                    className={`${MOVES} stroke-gm-coral`}
                    style={{ opacity: state === "broken" ? 1 : 0 }}
                />
            </g>
        </Canvas>
    );
};

/** A robot arm that overshoots its target again and again. */
const Robotics: Picture = ({ state }) => {
    const motion =
        state === "broken"
            ? "motion-safe:animate-[swi-wobble_0.55s_ease-in-out_infinite]"
            : state === "fixed"
              ? "motion-safe:animate-[swi-settle_1.4s_ease-out]"
              : "";
    return (
        <Canvas>
            <circle
                cx="236"
                cy="56"
                r="15"
                fill="none"
                strokeWidth="2.5"
                strokeDasharray="5 4"
                className="stroke-gm-gold"
            />
            <circle cx="236" cy="56" r="3" className="fill-gm-gold" />
            <rect x="92" y="150" width="96" height="18" rx="6" className="fill-gm-line" />
            <g className={motion} style={{ transformOrigin: "140px 150px" }}>
                <path
                    d="M140 150 L150 76 L236 56"
                    fill="none"
                    strokeWidth="13"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    className={`${MOVES} ${STROKE[tone(state)]}`}
                />
                <circle cx="150" cy="76" r="9" strokeWidth="4" className="fill-gm-night stroke-gm-grape-hi" />
                <circle cx="236" cy="56" r="7" className="fill-gm-cyan" />
            </g>
            <circle cx="140" cy="150" r="11" strokeWidth="4" className="fill-gm-night stroke-gm-grape-hi" />
        </Canvas>
    );
};

/** Packets cross the router until a line in its access list stops them. */
const Network: Picture = ({ state }) => {
    const down = state === "broken";
    const wire = down ? "stroke-gm-line" : state === "fixed" ? "stroke-gm-lime" : "stroke-gm-cyan";
    return (
        <Canvas>
            <line x1="56" y1="96" x2="160" y2="96" strokeWidth="4" className="stroke-gm-cyan" />
            <line
                x1="160"
                y1="96"
                x2="264"
                y2="96"
                strokeWidth="4"
                strokeDasharray={down ? "6 8" : undefined}
                className={`${MOVES} ${wire}`}
            />
            {[0, 1, 2].map(index => (
                <circle
                    key={`${index}-${state}`}
                    cx="58"
                    cy="96"
                    r="7"
                    className={`${down ? "fill-gm-coral motion-safe:animate-[swi-blocked_1.5s_linear_infinite]" : "fill-gm-gold motion-safe:animate-[swi-packet_1.8s_linear_infinite]"}`}
                    style={{ animationDelay: `${index * (down ? -500 : -600)}ms` }}
                />
            ))}
            <rect
                x="14"
                y="72"
                width="50"
                height="36"
                rx="6"
                strokeWidth="3"
                className="fill-gm-night stroke-gm-ink-soft"
            />
            <path d="M8 116 h62" strokeWidth="5" strokeLinecap="round" className="stroke-gm-ink-soft" />
            <circle
                cx="160"
                cy="96"
                r="30"
                strokeWidth="3.5"
                className={`${MOVES} fill-gm-night ${down ? "stroke-gm-coral" : state === "fixed" ? "stroke-gm-lime" : "stroke-gm-grape-hi"}`}
            />
            <path
                d={down ? "M149 85 l22 22 M171 85 l-22 22" : "M144 96 h32 M166 87 l10 9 l-10 9 M154 87 l-10 9 l10 9"}
                fill="none"
                strokeWidth="3.5"
                strokeLinecap="round"
                strokeLinejoin="round"
                className={down ? "stroke-gm-coral" : "stroke-gm-ink"}
            />
            {[64, 90, 116].map(y => (
                <g key={y}>
                    <rect
                        x="262"
                        y={y}
                        width="48"
                        height="22"
                        rx="5"
                        strokeWidth="2.5"
                        className="fill-gm-night stroke-gm-ink-soft"
                    />
                    <circle
                        cx="274"
                        cy={y + 11}
                        r="3.5"
                        className={`${MOVES} ${down ? "fill-gm-coral" : "fill-gm-lime"}`}
                    />
                </g>
            ))}
        </Canvas>
    );
};

export const STILL_WORTH_IT_PICTURES: Readonly<Record<string, Picture>> = {
    git: Git,
    sql: Sql,
    terminal: Terminal,
    api: Api,
    frontend: Frontend,
    python: Python,
    rust: Rust,
    agentic: Agentic,
    math: Maths,
    robotics: Robotics,
    network: Network,
};
