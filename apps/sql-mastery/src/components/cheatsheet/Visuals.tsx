"use client";

import { separator } from "@mastery/i18n/languages";
import { useId, useMemo, useState } from "react";

import { sqlLike } from "~/lib/cheatsheet/like";
import type { CheatVisual } from "~/lib/cheatsheet/types";
import { vennRegions } from "~/lib/learn/joins";
import type { CheatKey } from "~/translations/cheatsheet";

import { VennIcon } from "../learn/VennIcon";
import { useCheatText } from "./useCheatText";

/**
 * The cheat sheet's drawings. Each one explains something that is easier seen than read: the run
 * order of a query, what a join keeps, three-valued logic, GROUP BY next to a window function, a
 * LIKE pattern, a window frame. Colours follow the Datenblatt roles: amber for keys and focus, mint
 * for matched rows, coral for NULL, cobalt for relations.
 */

const frame = "border-gm-line bg-gm-gutter rounded-[8px] border p-3 sm:p-4";

// ─── Clause order ──────────────────────────────────────────────────────────────────────────────

const WRITTEN = ["SELECT", "FROM", "WHERE", "GROUP BY", "HAVING", "ORDER BY", "LIMIT"] as const;
const RUN = ["FROM", "WHERE", "GROUP BY", "HAVING", "SELECT", "ORDER BY", "LIMIT"] as const;
const STEP: Record<(typeof RUN)[number], CheatKey> = {
    FROM: "cheat.visual.step.from",
    WHERE: "cheat.visual.step.where",
    "GROUP BY": "cheat.visual.step.groupBy",
    HAVING: "cheat.visual.step.having",
    SELECT: "cheat.visual.step.select",
    "ORDER BY": "cheat.visual.step.orderBy",
    LIMIT: "cheat.visual.step.limit",
};
const ROW = 34;

export function ClauseOrder({ className = "" }: { className?: string }) {
    const { text } = useCheatText();
    const height = ROW * WRITTEN.length;
    const chip = (word: string, index: number) => (
        <span
            className={`flex items-center gap-2 [font-family:var(--font-code)] text-[0.8125rem] font-semibold ${
                word === "SELECT" ? "text-gm-cyan" : "text-gm-ink"
            }`}>
            <span className="text-gm-ink-dim w-3 text-end text-[11px] font-normal tabular-nums">{index + 1}</span>
            {word}
        </span>
    );
    return (
        <figure className={`${frame} ${className}`}>
            {/* The lines run from the left column to the right one, in every language. */}
            <div
                className="grid grid-cols-[auto_2.5rem_minmax(0,1fr)] gap-x-2 sm:grid-cols-[auto_5rem_minmax(0,1fr)]"
                dir="ltr">
                <p className="text-gm-ink-dim pb-2 text-xs font-semibold">{text("cheat.visual.written")}</p>
                <span />
                <p className="text-gm-ink-dim pb-2 text-xs font-semibold">{text("cheat.visual.runs")}</p>
                <ol className="flex flex-col" style={{ height }}>
                    {WRITTEN.map((word, index) => (
                        <li key={word} className="flex items-center" style={{ height: ROW }}>
                            {chip(word, index)}
                        </li>
                    ))}
                </ol>
                <svg
                    viewBox={`0 0 80 ${height}`}
                    preserveAspectRatio="none"
                    className="h-full w-full"
                    style={{ height }}
                    aria-hidden="true"
                    focusable="false">
                    {WRITTEN.map((word, from) => {
                        const to = RUN.indexOf(word);
                        const y1 = from * ROW + ROW / 2;
                        const y2 = to * ROW + ROW / 2;
                        const moved = from !== to;
                        return (
                            <path
                                key={word}
                                d={`M 2 ${y1} C 40 ${y1}, 40 ${y2}, 78 ${y2}`}
                                fill="none"
                                strokeWidth={word === "SELECT" ? 2.25 : 1.25}
                                vectorEffect="non-scaling-stroke"
                                style={{
                                    stroke:
                                        word === "SELECT"
                                            ? "var(--color-gm-cyan)"
                                            : moved
                                              ? "var(--color-gm-grape-hi)"
                                              : "var(--color-gm-line)",
                                }}
                            />
                        );
                    })}
                </svg>
                <ol className="flex min-w-0 flex-col" style={{ height }}>
                    {RUN.map((word, index) => (
                        // On a phone the step goes under its clause: beside it there is room for a word at most.
                        <li
                            key={word}
                            className="flex min-w-0 items-center gap-x-2 max-sm:flex-col max-sm:items-start max-sm:justify-center max-sm:leading-tight"
                            style={{ height: ROW }}>
                            {chip(word, index)}
                            <span className="text-gm-ink-soft max-w-full truncate text-xs max-sm:ps-5 max-sm:text-[11px]">
                                <bdi>{text(STEP[word])}</bdi>
                            </span>
                        </li>
                    ))}
                </ol>
            </div>
        </figure>
    );
}

// ─── Venn diagrams ─────────────────────────────────────────────────────────────────────────────

interface Regions {
    left: boolean;
    both: boolean;
    right: boolean;
}

/** Two circles with any of their three regions filled. `sideFill` colours the circles' own parts. */
function Venn({
    regions,
    sideFill,
    bothFill = "var(--color-gm-lime)",
    twice = false,
}: {
    regions: Regions;
    sideFill: string;
    bothFill?: string;
    twice?: boolean;
}) {
    const raw = useId();
    const id = raw.replace(/[^a-zA-Z0-9_-]/g, "");
    const left = { cx: 34, cy: 30, r: 24 };
    const right = { cx: 62, cy: 30, r: 24 };
    return (
        <svg viewBox="0 0 96 60" className="h-24 w-auto shrink-0" aria-hidden="true" focusable="false">
            <defs>
                <clipPath id={`${id}-l`}>
                    <circle {...left} />
                </clipPath>
                <mask id={`${id}-nr`}>
                    <rect width="96" height="60" fill="white" />
                    <circle {...right} fill="black" />
                </mask>
                <mask id={`${id}-nl`}>
                    <rect width="96" height="60" fill="white" />
                    <circle {...left} fill="black" />
                </mask>
            </defs>
            {regions.left && <circle {...left} mask={`url(#${id}-nr)`} style={{ fill: sideFill, opacity: 0.85 }} />}
            {regions.right && <circle {...right} mask={`url(#${id}-nl)`} style={{ fill: sideFill, opacity: 0.85 }} />}
            {regions.both && <circle {...right} clipPath={`url(#${id}-l)`} style={{ fill: bothFill }} />}
            <circle {...left} fill="none" strokeWidth={1.5} style={{ stroke: "var(--color-gm-ink-soft)" }} />
            <circle {...right} fill="none" strokeWidth={1.5} style={{ stroke: "var(--color-gm-ink-soft)" }} />
            <text
                x="22"
                y="34"
                textAnchor="middle"
                className="font-semibold"
                style={{ fill: "var(--color-gm-ink)", fontSize: 11 }}>
                A
            </text>
            <text
                x="74"
                y="34"
                textAnchor="middle"
                className="font-semibold"
                style={{ fill: "var(--color-gm-ink)", fontSize: 11 }}>
                B
            </text>
            {twice && (
                <text
                    x="48"
                    y="34"
                    textAnchor="middle"
                    className="font-bold"
                    style={{ fill: "var(--color-gm-void)", fontSize: 10 }}>
                    2×
                </text>
            )}
        </svg>
    );
}

function Legend({ items }: { items: { color: string; label: string }[] }) {
    return (
        <ul className="flex flex-col gap-1.5 text-xs">
            {items.map(item => (
                <li key={item.label} className="text-gm-ink-soft flex items-center gap-2">
                    <span className="h-3 w-3 shrink-0 rounded-[3px]" style={{ background: item.color }} />
                    {item.label}
                </li>
            ))}
        </ul>
    );
}

function JoinVisual({ join }: { join: Extract<CheatVisual, { kind: "join" }>["join"] }) {
    const { text } = useCheatText();
    const regions = vennRegions(join);
    if (!regions) {
        return (
            <figure className={`${frame} flex flex-wrap items-center gap-4`}>
                <VennIcon type="cross" className="h-16 w-auto" />
                <figcaption className="text-gm-ink-soft text-sm">{text("cheat.visual.cross")}</figcaption>
            </figure>
        );
    }
    const legend = [{ color: "var(--color-gm-lime)", label: text("cheat.visual.match") }];
    if (regions.left || regions.right)
        legend.push({ color: "var(--color-gm-coral)", label: text("cheat.visual.nullFilled") });
    return (
        <figure className={`${frame} flex flex-wrap items-center gap-x-6 gap-y-3`}>
            <Venn regions={regions} sideFill="var(--color-gm-coral)" />
            <div className="flex flex-col gap-2">
                <Legend items={legend} />
                <p className="text-gm-ink-dim text-xs">
                    A = {text("cheat.visual.left")} · B = {text("cheat.visual.right")}
                </p>
            </div>
        </figure>
    );
}

function AntiJoinVisual() {
    const { text } = useCheatText();
    return (
        <figure className={`${frame} flex flex-wrap items-center gap-x-6 gap-y-3`}>
            <Venn regions={{ left: true, both: false, right: false }} sideFill="var(--color-gm-coral)" />
            <div className="flex flex-col gap-2">
                <Legend items={[{ color: "var(--color-gm-coral)", label: text("cheat.visual.nullFilled") }]} />
                <p className="text-gm-ink-dim text-xs">
                    A = {text("cheat.visual.left")} · B = {text("cheat.visual.right")}
                </p>
            </div>
        </figure>
    );
}

const SET_REGIONS: Record<Extract<CheatVisual, { kind: "set" }>["op"], Regions> = {
    union: { left: true, both: true, right: true },
    unionAll: { left: true, both: true, right: true },
    intersect: { left: false, both: true, right: false },
    except: { left: true, both: false, right: false },
};

function SetVisual({ op }: { op: Extract<CheatVisual, { kind: "set" }>["op"] }) {
    const { text } = useCheatText();
    const legend = [{ color: "var(--color-gm-cyan)", label: text("cheat.visual.kept") }];
    if (op === "unionAll") legend.push({ color: "var(--color-gm-gold)", label: text("cheat.visual.twice") });
    return (
        <figure className={`${frame} flex flex-wrap items-center gap-x-6 gap-y-3`}>
            <Venn
                regions={SET_REGIONS[op]}
                sideFill="var(--color-gm-cyan)"
                bothFill={op === "unionAll" ? "var(--color-gm-gold)" : "var(--color-gm-cyan)"}
                twice={op === "unionAll"}
            />
            <div className="flex flex-col gap-2">
                <Legend items={legend} />
                <p className="text-gm-ink-dim text-xs">
                    A = {text("cheat.visual.first")} · B = {text("cheat.visual.second")}
                </p>
            </div>
        </figure>
    );
}

// ─── NULL logic ────────────────────────────────────────────────────────────────────────────────

type Tri = 1 | 0 | null;
const VALUES: Tri[] = [1, 0, null];
const and = (a: Tri, b: Tri): Tri => (a === 0 || b === 0 ? 0 : a === null || b === null ? null : 1);
const or = (a: Tri, b: Tri): Tri => (a === 1 || b === 1 ? 1 : a === null || b === null ? null : 0);
const not = (a: Tri): Tri => (a === null ? null : a === 1 ? 0 : 1);

function TriCell({ value, header = false }: { value: Tri; header?: boolean }) {
    const { text } = useCheatText();
    const word = value === null ? "NULL" : value === 1 ? text("cheat.visual.true") : text("cheat.visual.false");
    const tone = value === null ? "text-gm-coral italic" : value === 1 ? "text-gm-lime" : "text-gm-ink-soft";
    const Tag = header ? "th" : "td";
    return (
        <Tag
            scope={header ? "row" : undefined}
            className={`border-gm-rule border px-2 py-1 text-center [font-family:var(--font-code)] text-xs ${tone} ${
                header ? "bg-gm-deep font-semibold" : ""
            }`}>
            {word}
        </Tag>
    );
}

function TruthTable({ op, fn }: { op: string; fn: (a: Tri, b: Tri) => Tri }) {
    const { text } = useCheatText();
    return (
        <table className="border-collapse">
            <caption className="sr-only">{op}</caption>
            <thead>
                <tr>
                    <th
                        scope="col"
                        className="text-gm-cyan bg-gm-deep border-gm-rule border px-2 py-1 [font-family:var(--font-code)] text-xs">
                        {op}
                    </th>
                    {VALUES.map(value => (
                        <th
                            key={String(value)}
                            scope="col"
                            className={`bg-gm-deep border-gm-rule border px-2 py-1 [font-family:var(--font-code)] text-xs ${
                                value === null
                                    ? "text-gm-coral italic"
                                    : value === 1
                                      ? "text-gm-lime"
                                      : "text-gm-ink-soft"
                            }`}>
                            {value === null
                                ? "NULL"
                                : value === 1
                                  ? text("cheat.visual.true")
                                  : text("cheat.visual.false")}
                        </th>
                    ))}
                </tr>
            </thead>
            <tbody>
                {VALUES.map(a => (
                    <tr key={String(a)}>
                        <TriCell value={a} header />
                        {VALUES.map(b => (
                            <TriCell key={String(b)} value={fn(a, b)} />
                        ))}
                    </tr>
                ))}
            </tbody>
        </table>
    );
}

function NullLogic() {
    const { text } = useCheatText();
    return (
        <figure className={frame}>
            <figcaption className="text-gm-ink-dim mb-2 text-xs font-semibold">
                {text("cheat.visual.nullTable")}
            </figcaption>
            <div className="flex flex-wrap items-start gap-4">
                <TruthTable op="AND" fn={and} />
                <TruthTable op="OR" fn={or} />
                <table className="border-collapse">
                    <caption className="sr-only">NOT</caption>
                    <thead>
                        <tr>
                            <th
                                scope="col"
                                className="text-gm-cyan bg-gm-deep border-gm-rule border px-2 py-1 [font-family:var(--font-code)] text-xs">
                                NOT
                            </th>
                            <th scope="col" className="bg-gm-deep border-gm-rule border px-2 py-1" />
                        </tr>
                    </thead>
                    <tbody>
                        {VALUES.map(a => (
                            <tr key={String(a)}>
                                <TriCell value={a} header />
                                <TriCell value={not(a)} />
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
        </figure>
    );
}

// ─── GROUP BY vs. window ───────────────────────────────────────────────────────────────────────

const SAMPLE = [
    { name: "Super Comet", category: "Game" },
    { name: "Retro Box", category: "Console" },
    { name: "Dungeon Dash", category: "Game" },
    { name: "Pocket Glow", category: "Console" },
    { name: "Pixel Puzzle", category: "Game" },
];
const CATEGORY_TONE: Record<string, string> = {
    Game: "var(--color-gm-cyan)",
    Console: "var(--color-gm-grape-hi)",
};
const countOf = (category: string) => SAMPLE.filter(row => row.category === category).length;

function MiniTable({ head, rows }: { head: string[]; rows: { cells: string[]; tone: string }[] }) {
    return (
        <table className="w-full border-collapse [font-family:var(--font-code)] text-[11px]" dir="ltr">
            <thead>
                <tr>
                    {head.map(cell => (
                        <th
                            key={cell}
                            scope="col"
                            className="text-gm-cyan border-gm-rule border-b px-1.5 py-1 text-start font-semibold">
                            {cell}
                        </th>
                    ))}
                </tr>
            </thead>
            <tbody>
                {rows.map((row, index) => (
                    <tr key={index}>
                        {row.cells.map((cell, column) => (
                            <td
                                key={column}
                                className="border-gm-rule text-gm-ink border-b px-1.5 py-1 whitespace-nowrap">
                                {column === 0 && (
                                    <span
                                        className="me-1.5 inline-block h-2 w-2 rounded-full align-middle"
                                        style={{ background: row.tone }}
                                        aria-hidden="true"
                                    />
                                )}
                                {cell}
                            </td>
                        ))}
                    </tr>
                ))}
            </tbody>
        </table>
    );
}

function GroupVsWindow() {
    const { text, language } = useCheatText();
    const groups = ["Game", "Console"];
    return (
        <figure className={`${frame} grid gap-4 md:grid-cols-3`}>
            <div className="min-w-0">
                <p className="text-gm-ink-dim mb-1 text-xs font-semibold">
                    products · {text("cheat.visual.rows", { count: SAMPLE.length })}
                </p>
                <MiniTable
                    head={["category", "name"]}
                    rows={SAMPLE.map(row => ({ cells: [row.category, row.name], tone: CATEGORY_TONE[row.category]! }))}
                />
            </div>
            <div className="min-w-0">
                <p className="text-gm-ink-dim mb-1 [font-family:var(--font-code)] text-xs font-semibold">
                    GROUP BY category
                </p>
                <MiniTable
                    head={["category", "COUNT(*)"]}
                    rows={groups.map(category => ({
                        cells: [category, String(countOf(category))],
                        tone: CATEGORY_TONE[category]!,
                    }))}
                />
                <p className="text-gm-ink-soft mt-1.5 text-xs">
                    {text("cheat.visual.rows", { count: groups.length })}
                    {separator(language)}
                    {text("cheat.visual.groupNote")}
                </p>
            </div>
            <div className="min-w-0">
                <p className="text-gm-ink-dim mb-1 truncate [font-family:var(--font-code)] text-xs font-semibold">
                    COUNT(*) OVER (PARTITION BY category)
                </p>
                <MiniTable
                    head={["category", "name", "n"]}
                    rows={SAMPLE.map(row => ({
                        cells: [row.category, row.name, String(countOf(row.category))],
                        tone: CATEGORY_TONE[row.category]!,
                    }))}
                />
                <p className="text-gm-ink-soft mt-1.5 text-xs">
                    {text("cheat.visual.rows", { count: SAMPLE.length })}
                    {separator(language)}
                    {text("cheat.visual.windowNote")}
                </p>
            </div>
        </figure>
    );
}

// ─── LIKE tester ───────────────────────────────────────────────────────────────────────────────

/** The Byte Shop's product names, as in content/byteShop.ts. */
const PRODUCT_NAMES = [
    "Super Comet",
    "Retro Box",
    "Arcade Stick",
    "Dungeon Dash",
    "Pocket Glow",
    "Kart Rally 64",
    "Memory Card",
    "Space Lords",
    "Mini Cabinet",
    "Pixel Puzzle",
    "Wireless Pad",
    "Super Sprout",
    "Mega Super Kart",
];
const PRESETS = ["S%", "%Super%", "%t", "_e%", "%r_"];

function LikeTester() {
    const { text } = useCheatText();
    const inputId = useId();
    const [pattern, setPattern] = useState("%Super%");
    const matches = useMemo(() => new Set(PRODUCT_NAMES.filter(name => sqlLike(name, pattern))), [pattern]);
    return (
        <figure className={frame}>
            <div className="flex flex-wrap items-center gap-2">
                <label htmlFor={inputId} className="text-gm-ink-dim text-xs font-semibold">
                    {text("cheat.visual.likeLabel")}
                </label>
                <span className="text-gm-ink-soft [font-family:var(--font-code)] text-sm" dir="ltr">
                    LIKE &apos;
                    <input
                        id={inputId}
                        value={pattern}
                        onChange={event => setPattern(event.target.value)}
                        spellCheck={false}
                        autoCapitalize="off"
                        autoComplete="off"
                        className="border-gm-line bg-gm-night text-gm-gold focus:border-gm-cyan mx-0.5 w-32 rounded-[6px] border px-2 py-1 [font-family:var(--font-code)] text-sm outline-none"
                    />
                    &apos;
                </span>
                <span className="flex flex-wrap gap-1.5">
                    {PRESETS.map(preset => (
                        <button
                            key={preset}
                            type="button"
                            onClick={() => setPattern(preset)}
                            aria-pressed={pattern === preset}
                            className="border-gm-line text-gm-ink-soft hover:border-gm-cyan hover:text-gm-ink aria-pressed:border-gm-cyan aria-pressed:text-gm-ink focus-visible:outline-gm-cyan min-h-8 cursor-pointer rounded-full border px-2.5 [font-family:var(--font-code)] text-xs focus-visible:outline-3 focus-visible:outline-offset-2">
                            {preset}
                        </button>
                    ))}
                </span>
            </div>
            <ul className="mt-3 flex flex-wrap gap-1.5" aria-label={text("cheat.visual.likeHint")}>
                {PRODUCT_NAMES.map(name => {
                    const hit = matches.has(name);
                    return (
                        <li
                            key={name}
                            className={`rounded-[6px] border px-2 py-0.5 [font-family:var(--font-code)] text-xs transition-colors duration-150 motion-reduce:transition-none ${
                                hit
                                    ? "border-gm-lime/70 bg-gm-lime/15 text-gm-ink"
                                    : "border-gm-rule text-gm-ink-dim line-through decoration-1"
                            }`}>
                            <span className="sr-only">{hit ? "✓ " : "✗ "}</span>
                            {name}
                        </li>
                    );
                })}
            </ul>
            <figcaption className="text-gm-ink-soft mt-2 text-xs" aria-live="polite">
                {text("cheat.visual.likeCount", { count: matches.size, total: PRODUCT_NAMES.length })}
            </figcaption>
        </figure>
    );
}

// ─── Window frame ──────────────────────────────────────────────────────────────────────────────

const FRAMES = [
    { key: "cheat.visual.frame.neighbours", sql: "ROWS BETWEEN 1 PRECEDING AND 1 FOLLOWING", from: -1, to: 1 },
    {
        key: "cheat.visual.frame.running",
        sql: "ROWS BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW",
        from: -Infinity,
        to: 0,
    },
    { key: "cheat.visual.frame.lastThree", sql: "ROWS BETWEEN 2 PRECEDING AND CURRENT ROW", from: -2, to: 0 },
] as const;
const FRAME_ROWS = 7;

function FrameVisual() {
    const { text } = useCheatText();
    const [choice, setChoice] = useState(0);
    const [current, setCurrent] = useState(3);
    const picked = FRAMES[choice]!;
    const inFrame = (index: number) => index - current >= picked.from && index - current <= picked.to;
    return (
        <figure className={frame}>
            <div
                className="flex flex-wrap items-center gap-1.5"
                role="group"
                aria-label={text("cheat.visual.frameLabel")}>
                {FRAMES.map((option, index) => (
                    <button
                        key={option.key}
                        type="button"
                        onClick={() => setChoice(index)}
                        aria-pressed={choice === index}
                        className="border-gm-line text-gm-ink-soft hover:border-gm-cyan hover:text-gm-ink aria-pressed:border-gm-cyan aria-pressed:bg-gm-deep aria-pressed:text-gm-ink focus-visible:outline-gm-cyan min-h-8 cursor-pointer rounded-full border px-3 text-xs font-semibold focus-visible:outline-3 focus-visible:outline-offset-2">
                        {text(option.key)}
                    </button>
                ))}
            </div>
            <p className="text-gm-cyan mt-2 [font-family:var(--font-code)] text-xs" dir="ltr">
                {picked.sql}
            </p>
            <ol className="mt-3 flex gap-1" aria-label={text("cheat.visual.frameRows")}>
                {Array.from({ length: FRAME_ROWS }, (_, index) => {
                    const isCurrent = index === current;
                    const inside = inFrame(index);
                    return (
                        <li key={index} className="min-w-0 flex-1">
                            <button
                                type="button"
                                onClick={() => setCurrent(index)}
                                aria-current={isCurrent ? "true" : undefined}
                                aria-label={`${index + 1}${isCurrent ? `, ${text("cheat.visual.frameCurrent")}` : ""}`}
                                className={`focus-visible:outline-gm-cyan flex h-10 w-full cursor-pointer items-center justify-center rounded-[6px] border-2 text-xs font-semibold tabular-nums transition-colors duration-150 focus-visible:outline-3 focus-visible:outline-offset-2 motion-reduce:transition-none ${
                                    isCurrent
                                        ? "border-gm-cyan bg-gm-cyan text-gm-void"
                                        : inside
                                          ? "border-gm-lime bg-gm-lime/15 text-gm-ink"
                                          : "border-gm-rule text-gm-ink-dim"
                                }`}>
                                {index + 1}
                            </button>
                        </li>
                    );
                })}
            </ol>
            <figcaption className="text-gm-ink-dim mt-2 text-xs">{text("cheat.visual.frameRows")}</figcaption>
        </figure>
    );
}

// ─── Dispatcher ────────────────────────────────────────────────────────────────────────────────

export function CheatVisualView({ visual }: { visual: CheatVisual }) {
    switch (visual.kind) {
        case "clauseOrder":
            return <ClauseOrder />;
        case "join":
            return <JoinVisual join={visual.join} />;
        case "antiJoin":
            return <AntiJoinVisual />;
        case "set":
            return <SetVisual op={visual.op} />;
        case "nullLogic":
            return <NullLogic />;
        case "groupVsWindow":
            return <GroupVsWindow />;
        case "like":
            return <LikeTester />;
        case "frame":
            return <FrameVisual />;
    }
}
