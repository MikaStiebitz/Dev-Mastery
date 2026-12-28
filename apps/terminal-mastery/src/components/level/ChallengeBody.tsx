"use client";

import { Eye, Lightbulb, RotateCcw, ShieldCheck } from "lucide-react";
import { useCallback, useRef, useState } from "react";

import { RichText } from "~/components/RichText";
import { FileTree } from "~/components/terminal/FileTree";
import { ScriptEditor } from "~/components/terminal/ScriptEditor";
import { TerminalView, type TerminalHandle } from "~/components/terminal/TerminalView";
import { useI18n } from "~/contexts/LanguageContext";
import type { Level } from "~/content";
import { check, countsAsMistake, newSession, noteFor, type Verdict } from "~/engine/grade";
import type { RunResult } from "~/shell/session";

const EMPTY_RESULT: RunResult = { line: "", chunks: [], stdout: "", stderr: "", status: 0, mistake: false, editor: null, clear: false, pager: null };

/** What a learner can look at as "a solution": the reference command lines, or the script text. */
export function solutionText(level: Level): string {
    const goal = level.goal;
    if (!goal) return "";
    if (goal.kind === "output") return goal.solution;
    if (goal.kind === "state") return goal.solution.join("\n");
    return `# ${goal.path}\n${goal.solution.content}`;
}

export function ChallengeBody({ level, onSolved, solved }: { level: Level; onSolved: (mistakes: number, solutionUsed: boolean) => void; solved: boolean }) {
    const { t, pick } = useI18n();
    const [session, setSession] = useState(() => newSession(level));
    const [version, setVersion] = useState(0);
    const [resetCount, setResetCount] = useState(0);
    const [mistakes, setMistakes] = useState(0);
    const [hintsShown, setHintsShown] = useState(0);
    const [solutionShown, setSolutionShown] = useState(false);
    const [message, setMessage] = useState<string | null>(null);
    const [editing, setEditing] = useState<string | null>(null);
    const terminal = useRef<TerminalHandle>(null);
    const goal = level.goal;
    const scriptFile = goal?.kind === "script" ? goal.path : null;

    const evaluate = useCallback(
        (result: RunResult, explicit: boolean) => {
            if (solved) return;
            const verdict: Verdict = check(level, session, result);
            if (verdict.ok) {
                setMessage(null);
                onSolved(mistakes, solutionShown);
                return;
            }
            if (verdict.reason === "must-use") setMessage(t("level.verdict.mustUse", { command: verdict.missing ?? "" }));
            else if (verdict.reason === "hidden") setMessage(t("level.verdict.hidden"));
            else if (verdict.reason === "script") {
                const ran = scriptFile !== null && result.line.includes(scriptFile.replace(/^.*\//, ""));
                const text = verdict.say
                    ? pick(verdict.say)
                    : verdict.detail === "missing"
                        ? t("level.verdict.scriptMissing")
                        : verdict.detail === "mode"
                          ? t("level.verdict.scriptMode", { file: scriptFile ?? "" })
                          : verdict.detail === "status"
                            ? t("level.verdict.scriptStatus", { call: verdict.call ?? "", status: String(verdict.status ?? 0) })
                            : t("level.verdict.script", { call: verdict.call ?? "" });
                setMessage(explicit || ran ? text : null);
            } else {
                // Not right yet: say so only where the level knows this near miss.
                const note = explicit ? undefined : noteFor(level, session, result);
                setMessage(note ? pick(note.say) : null);
            }
        },
        [level, session, solved, onSolved, mistakes, solutionShown, scriptFile, t, pick],
    );

    function onRun(result: RunResult) {
        setVersion(v => v + 1);
        if (countsAsMistake(level, result)) setMistakes(count => count + 1);
        evaluate(result, false);
    }

    function reset() {
        setSession(newSession(level));
        setResetCount(count => count + 1);
        setVersion(v => v + 1);
        setMessage(null);
    }

    const hints = level.hints;
    const allHints = hintsShown >= hints.length;

    return (
        <div className="grid gap-4 lg:grid-cols-[minmax(0,27rem)_minmax(0,1fr)]">
            <section className="gm-panel flex flex-col gap-4 p-5" aria-label={t("level.task")}>
                <div>
                    <h2 className="text-gm-ink-dim mb-1 text-xs font-bold tracking-wide uppercase">{t("level.story")}</h2>
                    <p className="text-gm-ink-soft text-sm leading-relaxed">
                        <RichText text={pick(level.story)} />
                    </p>
                </div>
                <div className="border-gm-cyan-edge bg-gm-deep rounded-[0.9rem] border-2 p-4 [&_code]:bg-gm-void">
                    <h2 className="text-gm-cyan mb-1 text-xs font-bold tracking-wide uppercase">{t("level.task")}</h2>
                    <p className="text-gm-ink leading-relaxed">
                        <RichText text={pick(level.task)} />
                    </p>
                    {scriptFile ? (
                        <p className="text-gm-ink-dim mt-2 text-xs leading-relaxed">
                            <RichText text={t("level.script.hint", { file: scriptFile })} />
                        </p>
                    ) : null}
                </div>
                {level.concept ? (
                    <div>
                        <h2 className="text-gm-ink-dim mb-1 text-xs font-bold tracking-wide uppercase">{t("level.concept")}</h2>
                        <p className="text-gm-ink-soft text-sm leading-relaxed">
                            <RichText text={pick(level.concept)} />
                        </p>
                    </div>
                ) : null}

                {message ? (
                    <p role="status" className="border-gm-gold-edge bg-gm-gold/10 text-gm-ink rounded-[0.85rem] border-2 px-3 py-2 text-sm">
                        <RichText text={message} />
                    </p>
                ) : null}

                <div className="flex flex-col gap-2">
                    {hints.slice(0, hintsShown).map((hint, index) => (
                        <p key={index} className="bg-gm-deep text-gm-ink-soft [&_code]:bg-gm-void flex gap-2 rounded-[0.85rem] px-3 py-2 text-sm">
                            <Lightbulb className="text-gm-gold mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                            <span>
                                <RichText text={pick(hint)} />
                            </span>
                        </p>
                    ))}
                    {solutionShown ? (
                        <div className="bg-gm-void border-gm-line rounded-[0.85rem] border-2 p-3">
                            <p className="text-gm-ink-dim mb-1 text-xs font-bold uppercase">{t("level.solution.title")}</p>
                            <pre className="text-gm-lime overflow-x-auto [font-family:var(--font-code)] text-xs leading-5 whitespace-pre-wrap">{solutionText(level)}</pre>
                        </div>
                    ) : null}
                    <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-2">
                            {hints.length > 0 && !allHints ? (
                                <button type="button" onClick={() => setHintsShown(count => count + 1)} className="btn-arcade btn-arcade-night btn-arcade-sm">
                                    <Lightbulb className="h-4 w-4" aria-hidden="true" />
                                    {hintsShown === 0 ? t("level.hint.show") : t("level.hint.next")}
                                </button>
                            ) : null}
                            {allHints && !solutionShown && !solved ? (
                                <button
                                    type="button"
                                    onClick={() => setSolutionShown(true)}
                                    title={t("level.solution.warn")}
                                    className="btn-arcade btn-arcade-night btn-arcade-sm">
                                    <Eye className="h-4 w-4" aria-hidden="true" />
                                    {t("level.solution.show")}
                                </button>
                            ) : null}
                            {scriptFile && !solved ? (
                                <button
                                    type="button"
                                    onClick={() => {
                                        setVersion(v => v + 1);
                                        evaluate(EMPTY_RESULT, true);
                                    }}
                                    className="btn-arcade btn-arcade-grape btn-arcade-sm">
                                    <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                                    {t("level.script.check")}
                                </button>
                            ) : null}
                        </div>
                        <button type="button" onClick={reset} title={t("level.reset.hint")} className="btn-arcade btn-arcade-night btn-arcade-sm">
                            <RotateCcw className="h-4 w-4" aria-hidden="true" />
                            {t("level.reset")}
                        </button>
                    </div>
                    {solutionShown && !solved ? <p className="text-gm-ink-dim text-xs">{t("level.solution.warn")}</p> : null}
                </div>
                {mistakes > 0 ? <p className="text-gm-ink-dim text-xs">{t("level.mistakes", { count: mistakes })}</p> : null}
            </section>

            <section className="flex min-w-0 flex-col gap-4" aria-label={t("level.terminal")}>
                <TerminalView
                    key={resetCount}
                    session={session}
                    onRun={onRun}
                    onEdit={path => setEditing(path)}
                    welcome={t("level.welcome")}
                    label={t("terminal.label")}
                    className="h-[26rem] crt"
                    handle={terminal}
                    autoFocus={false}
                />
                <FileTree session={session} version={version} label={t("level.files")} className="max-h-60" />
            </section>

            {editing ? (
                <ScriptEditor
                    path={editing}
                    initial={session.readForEditor(editing)}
                    onCancel={() => setEditing(null)}
                    onSave={content => {
                        const problem = session.saveFromEditor(editing, content);
                        if (problem === null) {
                            setVersion(v => v + 1);
                            if (goal?.kind === "script") evaluate(EMPTY_RESULT, false);
                        }
                        return problem;
                    }}
                />
            ) : null}
        </div>
    );
}
