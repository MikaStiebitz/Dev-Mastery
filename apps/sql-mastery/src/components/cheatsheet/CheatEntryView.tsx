"use client";

import type { ExecOutcome } from "@mastery/sql-engine";
import {
    ArrowUpRight,
    ChevronDown,
    CornerDownLeft,
    FlaskConical,
    Lightbulb,
    Link2,
    Pencil,
    Play,
    RotateCcw,
    TriangleAlert,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useId, useState } from "react";

import { cheatEntryPath, exampleFor, findCheatEntry } from "~/lib/cheatsheet/entries";
import type { CheatEntry } from "~/lib/cheatsheet/types";
import { stagePlayground } from "~/lib/errors/links";
import { useSqlRun } from "~/lib/learn/run";

import { ResultTable } from "../console/ResultTable";
import { ExplainErrorLink } from "../errors/ExplainErrorLink";
import { RichText } from "../RichText";
import { SqlCode } from "./SqlCode";
import { useCheatText } from "./useCheatText";
import { CheatVisualView } from "./Visuals";

/**
 * One entry of the cheat sheet: a row that opens. Closed it shows the name, what it does and one
 * line; open it explains, shows the syntax, a drawing where one helps, and an example.
 *
 * On the page ("page") the example runs right there on a fresh copy of the data, can be edited and
 * taken to the playground. Next to the playground's editor ("panel") it goes into that editor.
 */

export type CheatMode = "page" | "panel";

interface CheatEntryViewProps {
    entry: CheatEntry;
    open: boolean;
    onToggle: () => void;
    mode: CheatMode;
    datasetId: string;
    /** The dataset's seed (schema and visible rows), for runs on the page. */
    seed: string;
    /** Panel only: put the SQL into the playground's editor, and run it there if asked. */
    onUse?: (sql: string, run: boolean) => void;
    /** Opens another entry and brings it into view. */
    onRelated: (id: string) => void;
}

const buttonBase =
    "focus-visible:outline-gm-cyan inline-flex min-h-9 cursor-pointer items-center gap-1.5 rounded-[6px] px-3 text-sm font-semibold transition-colors duration-150 focus-visible:outline-3 focus-visible:outline-offset-2 disabled:cursor-not-allowed disabled:opacity-60 motion-reduce:transition-none";
const primary = `${buttonBase} bg-gm-cyan text-gm-void hover:bg-gm-cyan/85`;
const secondary = `${buttonBase} border-gm-line text-gm-ink-soft hover:border-gm-cyan hover:text-gm-ink border`;

export function CheatEntryView({
    entry,
    open,
    onToggle,
    mode,
    datasetId,
    seed,
    onUse,
    onRelated,
}: CheatEntryViewProps) {
    const { text, pick, nameOf } = useCheatText();
    const bodyId = useId();
    const page = mode === "page";

    return (
        <article id={page ? entry.id : undefined} className="border-gm-rule scroll-mt-24 border-b last:border-b-0">
            <h3 className="m-0">
                <button
                    type="button"
                    onClick={onToggle}
                    aria-expanded={open}
                    aria-controls={bodyId}
                    className={`group hover:bg-gm-deep/50 focus-visible:outline-gm-cyan flex w-full cursor-pointer items-start gap-3 text-start transition-colors duration-150 focus-visible:outline-3 focus-visible:-outline-offset-3 motion-reduce:transition-none ${
                        page ? "px-4 py-3.5 sm:px-5" : "px-3 py-2.5"
                    } ${open ? "bg-gm-deep/40" : ""}`}>
                    <span
                        className={`min-w-0 flex-1 ${page ? "md:grid md:grid-cols-[minmax(0,15rem)_minmax(0,1fr)] md:gap-x-5" : ""}`}>
                        <span
                            dir="ltr"
                            className="text-gm-cyan block [font-family:var(--font-code)] text-sm font-semibold [overflow-wrap:anywhere]">
                            {nameOf(entry)}
                        </span>
                        <span className="block min-w-0">
                            <span className="text-gm-ink flex flex-wrap items-center gap-x-2 gap-y-1 text-sm font-semibold">
                                {pick(entry.title)}
                                {entry.writes && page && (
                                    <span className="border-gm-gold-edge text-gm-gold rounded-full border px-2 py-px text-[11px] font-bold">
                                        {text("cheat.entry.writes")}
                                    </span>
                                )}
                            </span>
                            <span className="text-gm-ink-soft mt-0.5 block text-[0.8125rem] leading-snug text-pretty">
                                <RichText text={pick(entry.summary)} />
                            </span>
                        </span>
                    </span>
                    <ChevronDown
                        className={`text-gm-ink-dim group-hover:text-gm-cyan mt-0.5 h-4 w-4 shrink-0 transition-transform duration-200 motion-reduce:transition-none ${
                            open ? "rotate-180" : ""
                        }`}
                        aria-hidden="true"
                    />
                </button>
            </h3>
            {open && (
                <div id={bodyId} className={page ? "px-4 pb-5 sm:px-5" : "px-3 pb-4"}>
                    <EntryBody
                        entry={entry}
                        mode={mode}
                        datasetId={datasetId}
                        seed={seed}
                        onUse={onUse}
                        onRelated={onRelated}
                    />
                </div>
            )}
        </article>
    );
}

function EntryBody({ entry, mode, datasetId, seed, onUse, onRelated }: Omit<CheatEntryViewProps, "open" | "onToggle">) {
    const { text, pick, nameOf } = useCheatText();
    const page = mode === "page";
    const example = exampleFor(entry, datasetId);
    const related = (entry.related ?? []).flatMap(id => findCheatEntry(id) ?? []);

    return (
        <div className={`flex flex-col gap-4 ${page ? "md:ps-[calc(15rem+1.25rem)]" : ""}`}>
            <p className="text-gm-ink max-w-[68ch] text-sm leading-relaxed text-pretty">
                <RichText text={pick(entry.explain)} />
            </p>

            <section aria-label={text("cheat.entry.syntax")}>
                <h4 className="text-gm-ink-dim mb-1.5 text-xs font-semibold">{text("cheat.entry.syntax")}</h4>
                <SqlCode sql={entry.syntax} className="bg-gm-night border-gm-line rounded-[8px] border px-3 py-2.5" />
            </section>

            {entry.visual && <CheatVisualView visual={entry.visual} />}

            {entry.tip && (
                <aside className="border-gm-gold-edge/60 bg-gm-gold/5 flex gap-2.5 rounded-[8px] border px-3 py-2.5">
                    <Lightbulb className="text-gm-gold mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                    <p className="text-gm-ink-soft text-sm leading-relaxed text-pretty">
                        <span className="text-gm-ink font-semibold">{text("cheat.entry.tip")}: </span>
                        <RichText text={pick(entry.tip)} />
                    </p>
                </aside>
            )}

            {page ? (
                <PageExample
                    key={`${entry.id}:${datasetId}`}
                    entry={entry}
                    example={example}
                    datasetId={datasetId}
                    seed={seed}
                />
            ) : (
                <PanelExample entry={entry} example={example} onUse={onUse} />
            )}

            {related.length > 0 && (
                <nav aria-label={text("cheat.entry.related")} className="flex flex-wrap items-center gap-1.5">
                    <span className="text-gm-ink-dim me-1 text-xs font-semibold">{text("cheat.entry.related")}:</span>
                    {related.map(other => (
                        <a
                            key={other.id}
                            href={cheatEntryPath(other.id)}
                            onClick={event => {
                                event.preventDefault();
                                onRelated(other.id);
                            }}
                            className="border-gm-line text-gm-ink-soft hover:border-gm-cyan hover:text-gm-ink focus-visible:outline-gm-cyan inline-flex min-h-8 items-center rounded-full border px-2.5 [font-family:var(--font-code)] text-xs focus-visible:outline-3 focus-visible:outline-offset-2"
                            dir="ltr">
                            {nameOf(other)}
                        </a>
                    ))}
                </nav>
            )}
        </div>
    );
}

/** Next to the playground's editor: the example, and two ways to take it over. */
function PanelExample({
    entry,
    example,
    onUse,
}: {
    entry: CheatEntry;
    example: string;
    onUse?: (sql: string, run: boolean) => void;
}) {
    const { text } = useCheatText();
    return (
        <section aria-label={text("cheat.entry.example")}>
            <h4 className="text-gm-ink-dim mb-1.5 text-xs font-semibold">{text("cheat.entry.example")}</h4>
            <SqlCode sql={example} className="bg-gm-night border-gm-line rounded-[8px] border px-3 py-2.5" />
            <div className="mt-2 flex flex-wrap items-center gap-2">
                <button type="button" className={primary} onClick={() => onUse?.(example, true)}>
                    <Play className="h-3.5 w-3.5" aria-hidden="true" />
                    {text("cheat.runInEditor")}
                </button>
                <button type="button" className={secondary} onClick={() => onUse?.(example, false)}>
                    <CornerDownLeft className="h-3.5 w-3.5" aria-hidden="true" />
                    {text("cheat.toEditor")}
                </button>
                <Link
                    href={cheatEntryPath(entry.id)}
                    className="text-gm-ink-soft hover:text-gm-cyan focus-visible:outline-gm-cyan ms-auto inline-flex min-h-9 items-center gap-1 rounded-[6px] px-1 text-xs font-semibold focus-visible:outline-3">
                    {text("cheat.entry.more")}
                    <ArrowUpRight className="h-3.5 w-3.5 rtl:-scale-x-100" aria-hidden="true" />
                </Link>
            </div>
        </section>
    );
}

type RunRequest = { sql: string } | null;

/**
 * On the page: run the example here, edit it, or take it to the playground. The parent keys it by
 * entry and dataset, so another dataset starts again from that dataset's example.
 */
function PageExample({
    entry,
    example,
    datasetId,
    seed,
}: {
    entry: CheatEntry;
    example: string;
    datasetId: string;
    seed: string;
}) {
    const { text } = useCheatText();
    const router = useRouter();
    const editorId = useId();
    const [editing, setEditing] = useState(false);
    const [code, setCode] = useState(example);
    const [request, setRequest] = useState<RunRequest>(null);
    const run = useSqlRun(seed, request?.sql ?? null);

    const start = () => setRequest({ sql: code });
    const busy = run.status === "loading";

    return (
        <section aria-label={text("cheat.entry.example")}>
            <div className="mb-1.5 flex flex-wrap items-baseline justify-between gap-2">
                <h4 className="text-gm-ink-dim text-xs font-semibold">{text("cheat.entry.example")}</h4>
                <a
                    href={cheatEntryPath(entry.id)}
                    className="text-gm-ink-dim hover:text-gm-cyan focus-visible:outline-gm-cyan inline-flex items-center gap-1 rounded-[4px] text-xs focus-visible:outline-3"
                    aria-label={text("cheat.entry.link")}
                    title={text("cheat.entry.link")}>
                    <Link2 className="h-3.5 w-3.5" aria-hidden="true" />#{entry.id}
                </a>
            </div>
            {editing ? (
                <textarea
                    id={editorId}
                    value={code}
                    onChange={event => setCode(event.target.value)}
                    onKeyDown={event => {
                        if (event.key === "Enter" && (event.ctrlKey || event.metaKey)) {
                            event.preventDefault();
                            start();
                        }
                    }}
                    aria-label={text("cheat.editLabel")}
                    rows={Math.max(3, code.split("\n").length + 1)}
                    spellCheck={false}
                    autoCapitalize="off"
                    autoComplete="off"
                    dir="ltr"
                    className="bg-gm-night border-gm-cyan text-gm-ink block w-full resize-y rounded-[8px] border-2 px-3 py-2.5 [font-family:var(--font-code)] text-[0.8125rem] leading-relaxed outline-none"
                />
            ) : (
                <SqlCode sql={code} className="bg-gm-night border-gm-line rounded-[8px] border px-3 py-2.5" />
            )}
            <div className="mt-2 flex flex-wrap items-center gap-2">
                <button type="button" className={primary} onClick={start} disabled={busy}>
                    <Play className="h-3.5 w-3.5" aria-hidden="true" />
                    {busy ? text("cheat.running") : text("cheat.run")}
                </button>
                {editing ? (
                    <button
                        type="button"
                        className={secondary}
                        disabled={code === example}
                        onClick={() => {
                            setCode(example);
                            setRequest(null);
                        }}>
                        <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                        {text("cheat.reset")}
                    </button>
                ) : (
                    <button type="button" className={secondary} onClick={() => setEditing(true)}>
                        <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                        {text("cheat.edit")}
                    </button>
                )}
                <button
                    type="button"
                    className={secondary}
                    onClick={() => {
                        stagePlayground(code, datasetId);
                        router.push("/playground/");
                    }}>
                    <FlaskConical className="h-3.5 w-3.5" aria-hidden="true" />
                    {text("cheat.toPlayground")}
                </button>
            </div>
            {entry.writes && <p className="text-gm-ink-dim mt-2 text-xs">{text("cheat.entry.writesNote")}</p>}
            <div aria-live="polite">
                {run.status === "done" && <RunResult outcome={run.outcome} />}
                {run.status === "failed" && (
                    <p className="text-gm-coral mt-3 flex items-center gap-2 text-sm">
                        <TriangleAlert className="h-4 w-4 shrink-0" aria-hidden="true" />
                        {text("cheat.result.failed")}
                    </p>
                )}
            </div>
        </section>
    );
}

function RunResult({ outcome }: { outcome: ExecOutcome }) {
    const { text } = useCheatText();
    if (!outcome.ok) {
        return (
            <p className="border-gm-coral/50 bg-gm-coral/10 text-gm-coral mt-3 rounded-[8px] border px-3 py-2 [font-family:var(--font-code)] text-xs [overflow-wrap:anywhere]">
                {outcome.error}
                <ExplainErrorLink error={outcome.error} />
            </p>
        );
    }
    if (outcome.results.length === 0) {
        return (
            <p className="text-gm-lime mt-3 text-sm">
                {outcome.changes === 0
                    ? text("cheat.result.done")
                    : outcome.changes === 1
                      ? text("cheat.result.changedOne")
                      : text("cheat.result.changes", { count: outcome.changes })}
            </p>
        );
    }
    const total = outcome.results.length;
    return (
        <div className="gm-scroll mt-3 max-h-[26rem] overflow-y-auto">
            {outcome.results.map((set, index) => (
                <div key={index}>
                    <p className="text-gm-ink-dim mt-1 text-xs font-semibold">
                        {total > 1 ? text("cheat.result.more", { index: index + 1, total }) : text("cheat.result")}
                    </p>
                    <ResultTable set={set} />
                </div>
            ))}
        </div>
    );
}
