"use client";

import dynamic from "next/dynamic";

import type { CodeEditorProps } from "./CodeEditor";

/** CodeMirror loads after the page: the lesson text is readable before the editor arrives. */
const LazyEditor = dynamic(() => import("./CodeEditor"), {
    ssr: false,
    loading: () => <div className="bg-gm-void h-full min-h-48 animate-pulse motion-reduce:animate-none" aria-hidden="true" />,
});

export function Editor(props: CodeEditorProps) {
    return <LazyEditor {...props} />;
}
