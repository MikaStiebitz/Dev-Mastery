"use client";

import { autocompletion, closeBrackets, closeBracketsKeymap } from "@codemirror/autocomplete";
import { defaultKeymap, history, historyKeymap } from "@codemirror/commands";
import { css } from "@codemirror/lang-css";
import { html } from "@codemirror/lang-html";
import { bracketMatching, indentOnInput, syntaxHighlighting } from "@codemirror/language";
import { EditorState } from "@codemirror/state";
import { EditorView, highlightActiveLine, highlightActiveLineGutter, keymap, lineNumbers } from "@codemirror/view";
import { classHighlighter } from "@lezer/highlight";
import { useEffect, useRef } from "react";

export interface CodeEditorProps {
    value: string;
    onChange?: (value: string) => void;
    language: "css" | "html";
    readOnly?: boolean;
    /** The accessible name of the editor (a textbox): "CSS editor". */
    label: string;
    /** Ctrl/Cmd + Enter: check the answer. */
    onSubmit?: () => void;
    className?: string;
}

/**
 * The code editor: CodeMirror 6 in the arcade palette (the colours are CSS variables, see globals.css).
 * Tab moves focus on (so the editor is never a keyboard trap); Ctrl/Cmd + Enter checks the answer.
 */
export function CodeEditor({
    value,
    onChange,
    language,
    readOnly = false,
    label,
    onSubmit,
    className = "",
}: CodeEditorProps) {
    const host = useRef<HTMLDivElement>(null);
    const view = useRef<EditorView | null>(null);
    const handlers = useRef({ onChange, onSubmit });
    handlers.current = { onChange, onSubmit };

    useEffect(() => {
        if (!host.current) return;
        const state = EditorState.create({
            doc: value,
            extensions: [
                lineNumbers(),
                highlightActiveLine(),
                highlightActiveLineGutter(),
                history(),
                indentOnInput(),
                bracketMatching(),
                closeBrackets(),
                autocompletion(),
                language === "css" ? css() : html(),
                syntaxHighlighting(classHighlighter),
                EditorView.lineWrapping,
                EditorState.readOnly.of(readOnly),
                EditorView.editable.of(!readOnly),
                EditorView.contentAttributes.of({
                    "aria-label": label,
                    spellcheck: "false",
                    autocapitalize: "off",
                    autocorrect: "off",
                }),
                keymap.of([
                    {
                        key: "Mod-Enter",
                        run: () => {
                            handlers.current.onSubmit?.();
                            return true;
                        },
                    },
                    ...closeBracketsKeymap,
                    ...defaultKeymap,
                    ...historyKeymap,
                ]),
                EditorView.updateListener.of(update => {
                    if (update.docChanged) handlers.current.onChange?.(update.state.doc.toString());
                }),
            ],
        });
        view.current = new EditorView({ state, parent: host.current });
        return () => {
            view.current?.destroy();
            view.current = null;
        };
        // The editor is rebuilt only when its kind changes; the text is synced below.
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [language, readOnly, label]);

    // A value that changed from outside (reset, show solution, another level) replaces the document.
    useEffect(() => {
        const current = view.current;
        if (!current || current.state.doc.toString() === value) return;
        current.dispatch({ changes: { from: 0, to: current.state.doc.length, insert: value } });
    }, [value]);

    return <div ref={host} className={`min-h-0 overflow-hidden ${className}`} />;
}
