"use client";

import { Play, RotateCcw } from "lucide-react";
import { useEffect, useId, useState } from "react";

import { useI18n } from "~/contexts/LanguageContext";
import { inputLines, useDraft } from "~/lib/drafts";
import { usePython, warmUpPython } from "~/lib/engine";
import { useGrading } from "~/lib/useGrading";

import { Console } from "./Console";
import { Editor } from "./Editor";
import { PageLayout } from "./layout/PageLayout";

/** The first program, in the learner's language: the comment and the texts, never the code. */
const STARTER = {
    en: `# A free Python sandbox. Press Run (Ctrl/Cmd+Enter).
name = input("Your name? ")
for i in range(3):
    print(f"{i + 1}: Hello, {name}!")
`,
    de: `# Eine freie Python-Spielwiese. Drücke Ausführen (Strg/Cmd+Enter).
name = input("Wie heißt du? ")
for i in range(3):
    print(f"{i + 1}: Hallo, {name}!")
`,
} as const;

/** A free sandbox: the editor, your own input for input(), and the console. Nothing here counts as progress. */
export function Playground() {
    const { t, language } = useI18n();
    const grading = useGrading();
    const python = usePython();
    const editorHelp = useId();
    const { code, setCode, reset } = useDraft("playground", STARTER[language]);
    const [stdin, setStdin] = useState("Ada");

    useEffect(() => warmUpPython(), []);

    const onRun = () => void grading.execute({ code, stdin: inputLines(stdin) });

    return (
        <PageLayout>
            <section className="container mx-auto px-4 py-6 sm:py-8">
                <h1 className="font-display text-gm-ink text-2xl sm:text-3xl">{t("playground.title")}</h1>
                <p className="text-gm-ink-soft mt-1 max-w-2xl text-sm">{t("playground.lead")}</p>

                <div className="mt-5 grid gap-5 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)]">
                    <div>
                        <div className="border-gm-line bg-gm-void h-96 overflow-hidden rounded-[0.8rem] border-2">
                            <Editor
                                value={code}
                                onChange={setCode}
                                onRun={onRun}
                                label={t("editor.label")}
                                describedBy={editorHelp}
                                autoFocus
                            />
                        </div>
                        <p id={editorHelp} className="text-gm-ink-dim mt-1.5 text-xs">
                            <span className="pointer-coarse:hidden">{t("editor.keys")}</span>
                            <span className="pointer-fine:hidden">{t("editor.keysTouch")}</span>
                        </p>
                        <div className="mt-3 flex gap-2">
                            <button
                                type="button"
                                onClick={onRun}
                                disabled={grading.busy}
                                className="btn-arcade btn-arcade-lime btn-arcade-sm">
                                <Play className="h-4 w-4" aria-hidden="true" />
                                {t("editor.run")}
                            </button>
                            <button
                                type="button"
                                onClick={() => {
                                    reset();
                                    grading.clear();
                                }}
                                className="text-gm-ink-dim hover:text-gm-ink focus-visible:outline-gm-cyan ms-auto inline-flex min-h-10 cursor-pointer items-center gap-2 rounded-full px-3 text-sm font-semibold focus-visible:outline-2 focus-visible:outline-offset-2">
                                <RotateCcw className="h-4 w-4" aria-hidden="true" />
                                {t("editor.reset")}
                            </button>
                        </div>
                    </div>
                    <div className="grid content-start gap-3">
                        <label className="text-gm-ink-soft grid gap-1 text-xs font-semibold">
                            {t("editor.stdin")}
                            <textarea
                                value={stdin}
                                onChange={event => setStdin(event.target.value)}
                                rows={3}
                                spellCheck={false}
                                className="border-gm-line bg-gm-void text-gm-ink focus-visible:outline-gm-cyan rounded-[0.5rem] border-2 p-2 [font-family:var(--font-code)] text-xs focus-visible:outline-2"
                            />
                            <span className="text-gm-ink-dim font-normal">{t("editor.stdinHelp")}</span>
                        </label>
                        <Console outcome={grading.outcome} running={grading.running} python={python} />
                    </div>
                </div>
            </section>
        </PageLayout>
    );
}
