"use client";

import { autocompletion, closeBrackets, closeBracketsKeymap, completionKeymap } from "@codemirror/autocomplete";
import { defaultKeymap, history, historyKeymap, indentWithTab } from "@codemirror/commands";
import { python } from "@codemirror/lang-python";
import { bracketMatching, HighlightStyle, indentOnInput, indentUnit, syntaxHighlighting } from "@codemirror/language";
import { Compartment, EditorState, Prec, StateField, Transaction, type Text } from "@codemirror/state";
import {
    Decoration,
    type DecorationSet,
    Direction,
    drawSelection,
    EditorView,
    highlightActiveLine,
    highlightActiveLineGutter,
    keymap,
    lineNumbers,
    placeholder,
} from "@codemirror/view";
import { tags } from "@lezer/highlight";
import { uprightParts } from "@mastery/i18n/bidi";
import { isRightToLeft } from "@mastery/i18n/languages";
import { useEffect, useRef } from "react";

import { useI18n } from "~/contexts/LanguageContext";
import { rightToLeftComment } from "~/lib/comment";

/**
 * The Python editor: CodeMirror with Python highlighting in the app's palette, line numbers,
 * bracket matching, auto-indent (four spaces), closing brackets and undo. Ctrl/Cmd+Enter runs.
 * Tab indents, as in every code editor; Esc, then Tab, leaves the editor for keyboard users.
 *
 * It keeps its own document and reports changes; when `value` is set from outside (a reset, a new
 * level) the document is replaced. This module and CodeMirror load as one lazy chunk.
 */

const v = (token: string) => `var(--color-gm-${token})`;

const highlight = HighlightStyle.define([
    {
        tag: [tags.keyword, tags.controlKeyword, tags.operatorKeyword, tags.modifier],
        color: v("cyan"),
        fontWeight: "600",
    },
    { tag: [tags.string, tags.special(tags.string)], color: v("gold") },
    { tag: [tags.number, tags.bool, tags.null], color: v("gold") },
    {
        tag: [tags.function(tags.variableName), tags.function(tags.propertyName), tags.definition(tags.name)],
        color: v("grape-hi"),
    },
    { tag: [tags.className, tags.typeName, tags.standard(tags.name)], color: v("grape-hi") },
    { tag: [tags.lineComment, tags.blockComment, tags.comment], color: v("ink-dim"), fontStyle: "italic" },
    { tag: [tags.operator, tags.punctuation, tags.paren, tags.squareBracket, tags.brace], color: v("ink-soft") },
    { tag: [tags.name, tags.variableName, tags.propertyName], color: v("ink") },
    { tag: tags.self, color: v("coral") },
    { tag: tags.invalid, color: v("coral"), textDecoration: "underline wavy" },
]);

const theme = EditorView.theme(
    {
        "&": { height: "100%", backgroundColor: v("void"), color: v("ink"), fontSize: "0.875rem" },
        "&.cm-focused": { outline: "none" },
        ".cm-scroller": { fontFamily: "var(--font-code)", lineHeight: "1.6", overflow: "auto" },
        ".cm-content": {
            padding: "0.5rem 0",
            caretColor: v("lime"),
            fontVariantLigatures: "none",
            fontFeatureSettings: '"liga" 0, "calt" 0',
        },
        ".cm-line": { padding: "0 0.75rem" },
        ".cm-cursor, .cm-dropCursor": { borderLeft: `2px solid ${v("lime")}` },
        "@media (prefers-reduced-motion: reduce)": { ".cm-cursorLayer": { animation: "none !important" } },
        ".cm-gutters": {
            backgroundColor: v("gutter"),
            color: v("ink-dim"),
            borderRight: `1px solid ${v("line")}`,
            fontFamily: "var(--font-code)",
        },
        ".cm-lineNumbers .cm-gutterElement": { padding: "0 0.5rem 0 0.75rem", minWidth: "2.25rem" },
        ".cm-activeLineGutter": { backgroundColor: v("deep"), color: v("ink") },
        ".cm-activeLine": { backgroundColor: `color-mix(in oklab, ${v("deep")} 55%, transparent)` },
        "&.cm-focused > .cm-scroller > .cm-selectionLayer .cm-selectionBackground, .cm-selectionBackground, .cm-content ::selection":
            { backgroundColor: `color-mix(in oklab, ${v("grape")} 55%, ${v("void")})` },
        ".cm-matchingBracket": {
            backgroundColor: `color-mix(in oklab, ${v("cyan")} 22%, transparent)`,
            outline: `1px solid ${v("cyan")}`,
            color: v("ink"),
        },
        ".cm-nonmatchingBracket": { outline: `1px solid ${v("coral")}`, color: v("coral") },
        ".cm-placeholder": { color: v("ink-dim"), fontStyle: "italic" },
        ".cm-tooltip": {
            backgroundColor: v("deep"),
            border: `2px solid ${v("line")}`,
            borderRadius: "8px",
            overflow: "hidden",
        },
        ".cm-tooltip-autocomplete > ul": { fontFamily: "var(--font-code)", fontSize: "0.8125rem" },
        ".cm-tooltip-autocomplete > ul > li": { padding: "0.2rem 0.6rem", color: v("ink-soft") },
        ".cm-tooltip-autocomplete > ul > li[aria-selected]": { backgroundColor: v("grape"), color: v("ink") },
    },
    { dark: true },
);

const compartments = { editable: new Compartment(), attributes: new Compartment(), wrapping: new Compartment() };

/** The words of a Persian comment run from right to left inside code that runs from left to right. */
const commentWords = Decoration.mark({ attributes: { dir: "rtl" }, bidiIsolate: Direction.RTL });
/** A piece of code in those words, "1..n" or "f()", runs like the code again. */
const codeInWords = Decoration.mark({ attributes: { dir: "ltr" }, bidiIsolate: Direction.LTR });

function markComments(doc: Text): DecorationSet {
    const marks = [];
    let start = 0;
    for (const line of doc.iterLines()) {
        const words = rightToLeftComment(line);
        if (words !== null) {
            const from = start + words;
            marks.push(commentWords.range(from, start + line.length));
            for (const part of uprightParts(line.slice(words)))
                marks.push(codeInWords.range(from + part.from, from + part.to));
        }
        start += line.length + 1;
    }
    return Decoration.set(marks);
}

const rightToLeftComments = StateField.define<DecorationSet>({
    create: state => markComments(state.doc),
    update: (marks, transaction) => (transaction.docChanged ? markComments(transaction.newDoc) : marks),
    provide: field => [EditorView.decorations.from(field), EditorView.bidiIsolatedRanges.from(field)],
});

const contentAttributes = (label: string, describedBy: string | undefined) =>
    EditorView.contentAttributes.of({
        "aria-label": label,
        ...(describedBy ? { "aria-describedby": describedBy } : {}),
        spellcheck: "false",
        autocapitalize: "off",
        autocorrect: "off",
    });

/** A long Persian comment would start outside the box, on the right: wrap it instead. */
const wrapping = (language: string) => (isRightToLeft(language) ? EditorView.lineWrapping : []);

export interface CodeEditorProps {
    value: string;
    onChange: (value: string) => void;
    /** Ctrl/Cmd+Enter. */
    onRun?: () => void;
    /** The editor's accessible name. */
    label: string;
    /** The id of the text that explains the keys. */
    describedBy?: string;
    placeholderText?: string;
    readOnly?: boolean;
    autoFocus?: boolean;
}

export default function CodeEditor({
    value,
    onChange,
    onRun,
    label,
    describedBy,
    placeholderText,
    readOnly = false,
    autoFocus = false,
}: CodeEditorProps) {
    const { language } = useI18n();
    const host = useRef<HTMLDivElement>(null);
    const viewRef = useRef<EditorView | null>(null);
    const latest = useRef({ onChange, onRun });
    latest.current = { onChange, onRun };

    useEffect(() => {
        const view = new EditorView({
            parent: host.current!,
            state: EditorState.create({
                doc: value,
                // The starter is a comment with the goal: typing starts after it, not in front of it.
                selection: { anchor: value.length },
                extensions: [
                    lineNumbers(),
                    highlightActiveLineGutter(),
                    history(),
                    drawSelection(),
                    indentOnInput(),
                    indentUnit.of("    "),
                    bracketMatching(),
                    closeBrackets(),
                    autocompletion({ activateOnTyping: false }),
                    highlightActiveLine(),
                    python(),
                    syntaxHighlighting(highlight),
                    theme,
                    Prec.highest(
                        keymap.of([
                            {
                                key: "Mod-Enter",
                                run: () => {
                                    latest.current.onRun?.();
                                    return true;
                                },
                            },
                        ]),
                    ),
                    keymap.of([
                        ...closeBracketsKeymap,
                        ...defaultKeymap,
                        ...historyKeymap,
                        ...completionKeymap,
                        indentWithTab,
                    ]),
                    placeholderText ? placeholder(placeholderText) : [],
                    // Lowest: its element goes around those of the highlighting, not inside them
                    Prec.lowest(rightToLeftComments),
                    compartments.attributes.of(contentAttributes(label, describedBy)),
                    compartments.wrapping.of(wrapping(language)),
                    compartments.editable.of([EditorView.editable.of(!readOnly), EditorState.readOnly.of(readOnly)]),
                    EditorView.updateListener.of(update => {
                        if (update.docChanged) latest.current.onChange(update.state.doc.toString());
                    }),
                ],
            }),
        });
        viewRef.current = view;
        return () => {
            view.destroy();
            viewRef.current = null;
        };
        // The editor is created once; later changes arrive through the effects below.
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    // `value` set from outside (reset, another level): replace the document, only when it differs. A starter
    // that follows the page's language is no step to undo: that would bring the old language back as a draft.
    const shownLanguage = useRef(language);
    useEffect(() => {
        const view = viewRef.current;
        const translated = shownLanguage.current !== language;
        shownLanguage.current = language;
        if (!view || view.state.doc.toString() === value) return;
        view.dispatch({
            changes: { from: 0, to: view.state.doc.length, insert: value },
            selection: { anchor: value.length },
            annotations: translated ? Transaction.addToHistory.of(false) : [],
        });
    }, [value, language]);

    useEffect(() => {
        viewRef.current?.dispatch({
            effects: compartments.editable.reconfigure([
                EditorView.editable.of(!readOnly),
                EditorState.readOnly.of(readOnly),
            ]),
        });
    }, [readOnly]);

    useEffect(() => {
        viewRef.current?.dispatch({
            effects: [
                compartments.attributes.reconfigure(contentAttributes(label, describedBy)),
                compartments.wrapping.reconfigure(wrapping(language)),
            ],
        });
    }, [label, describedBy, language]);

    useEffect(() => {
        if (!autoFocus || readOnly) return;
        // Not on touch screens: the keyboard would cover the task.
        if (window.matchMedia?.("(pointer: coarse)").matches) return;
        viewRef.current?.focus();
    }, [autoFocus, readOnly]);

    return <div ref={host} dir="ltr" className="h-full min-h-0" />;
}
