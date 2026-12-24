"use client";

import { RotateCcw } from "lucide-react";
import { useRef, useState } from "react";

import { PageLayout } from "~/components/layout/PageLayout";
import { FileTree } from "~/components/terminal/FileTree";
import { ScriptEditor } from "~/components/terminal/ScriptEditor";
import { TerminalView, type TerminalHandle } from "~/components/terminal/TerminalView";
import { useI18n } from "~/contexts/LanguageContext";
import { PLAYGROUND_EXAMPLES, PLAYGROUND_SPEC } from "~/content/playground";
import { Session } from "~/shell/session";

/** A free shell on a small project. Nothing here is graded or saved. */
export function Playground() {
    const { t, pick } = useI18n();
    const [session, setSession] = useState(() => new Session(PLAYGROUND_SPEC));
    const [resets, setResets] = useState(0);
    const [version, setVersion] = useState(0);
    const [editing, setEditing] = useState<string | null>(null);
    const terminal = useRef<TerminalHandle>(null);

    return (
        <PageLayout>
            <div className="container mx-auto px-4 py-8">
                <div className="mb-6 flex flex-wrap items-end gap-4">
                    <div className="me-auto max-w-2xl">
                        <h1 className="font-display text-gm-ink text-3xl">{t("playground.title")}</h1>
                        <p className="text-gm-ink-soft mt-2">{t("playground.intro")}</p>
                    </div>
                    <button
                        type="button"
                        className="btn-arcade btn-arcade-night"
                        onClick={() => {
                            setSession(new Session(PLAYGROUND_SPEC));
                            setResets(count => count + 1);
                            setVersion(v => v + 1);
                        }}>
                        <RotateCcw className="h-4 w-4" aria-hidden="true" />
                        {t("playground.reset")}
                    </button>
                </div>

                <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,22rem)]">
                    <div className="flex min-w-0 flex-col gap-4">
                        <TerminalView
                            key={resets}
                            session={session}
                            onRun={() => setVersion(v => v + 1)}
                            onEdit={path => setEditing(path)}
                            welcome={t("level.welcome")}
                            label={t("terminal.label")}
                            className="crt h-[28rem]"
                            handle={terminal}
                        />
                        <section aria-labelledby="examples-title">
                            <h2 id="examples-title" className="text-gm-ink-dim mb-2 text-xs font-bold tracking-wide uppercase">
                                {t("playground.try")}
                            </h2>
                            <ul className="flex flex-wrap gap-2" role="list">
                                {PLAYGROUND_EXAMPLES.map(example => (
                                    <li key={example.line}>
                                        <button
                                            type="button"
                                            title={example.line}
                                            onClick={() => {
                                                terminal.current?.run(example.line);
                                                terminal.current?.focus();
                                            }}
                                            className="gm-chip border-gm-line focus-visible:outline-gm-cyan hover:border-gm-cyan min-h-10 cursor-pointer focus-visible:outline-3 focus-visible:outline-offset-2">
                                            {pick(example.label)}
                                        </button>
                                    </li>
                                ))}
                            </ul>
                        </section>
                    </div>
                    <FileTree session={session} version={version} label={t("level.files")} className="max-h-[34rem]" />
                </div>
            </div>
            {editing ? (
                <ScriptEditor
                    path={editing}
                    initial={session.readForEditor(editing)}
                    onCancel={() => setEditing(null)}
                    onSave={content => {
                        const problem = session.saveFromEditor(editing, content);
                        if (problem === null) setVersion(v => v + 1);
                        return problem;
                    }}
                />
            ) : null}
        </PageLayout>
    );
}
