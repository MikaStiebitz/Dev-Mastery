"use client";

import type { Localized } from "@mastery/i18n/text";
import { AlertTriangle, Lock, Monitor, Smartphone, Tablet } from "lucide-react";
import { useState, type Ref } from "react";

import { CodeEditor } from "~/components/editor/CodeEditor";
import { Preview, type PreviewHandle } from "~/components/editor/Preview";
import { RichText } from "~/components/RichText";
import { useI18n } from "~/contexts/LanguageContext";
import type { Engine, Files } from "~/content/types";

export type Tab = "html" | "css";

const DEVICES = [
    { id: "phone", width: 375, icon: Smartphone },
    { id: "tablet", width: 768, icon: Tablet },
    { id: "desktop", width: 1100, icon: Monitor },
] as const;

export interface WorkspaceProps {
    engine: Engine;
    files: Files;
    onFiles: (files: Files) => void;
    /** The files the learner may change; the other tab is shown read-only. */
    editable: readonly Tab[];
    /** The width the page is laid out and graded at. */
    previewWidth: number;
    /** Offer the phone / tablet / desktop switch. */
    responsive?: boolean;
    previewRef: Ref<PreviewHandle>;
    onSubmit?: () => void;
    /** The height of the editor in px. */
    editorHeight?: number;
    previewHeight?: number;
    /** Tabs to show; a playground shows both. */
    tabs?: readonly Tab[];
}

/** The editor tabs with the live preview under them: the same in a lesson, an exam and the playground. */
export function Workspace({
    engine,
    files,
    onFiles,
    editable,
    previewWidth,
    responsive = false,
    previewRef,
    onSubmit,
    editorHeight = 280,
    previewHeight = 340,
    tabs = ["html", "css"],
}: WorkspaceProps) {
    const { t, pick } = useI18n();
    const first = tabs.find(tab => editable.includes(tab)) ?? tabs[0] ?? "css";
    const [tab, setTab] = useState<Tab>(first);
    const [device, setDevice] = useState<number | null>(null);
    const [error, setError] = useState<Localized | null>(null);
    const viewWidth = device ?? previewWidth;
    const canEdit = editable.includes(tab);

    return (
        <div className="flex min-w-0 flex-col gap-4">
            <div className="gm-inset overflow-hidden">
                <div
                    role="tablist"
                    aria-label={t("ws.files")}
                    className="border-gm-line bg-gm-night flex items-center gap-1 border-b-2 px-2 py-1.5">
                    {tabs.map(name => {
                        const selected = tab === name;
                        const locked = !editable.includes(name);
                        return (
                            <button
                                key={name}
                                type="button"
                                role="tab"
                                id={`tab-${name}`}
                                aria-selected={selected}
                                aria-controls="editor-panel"
                                onClick={() => setTab(name)}
                                className={`font-code focus-visible:outline-gm-cyan flex min-h-9 cursor-pointer items-center gap-1.5 rounded-lg px-3 text-sm font-semibold transition-colors duration-150 focus-visible:outline-2 ${
                                    selected ? "bg-gm-deep text-gm-ink" : "text-gm-ink-dim hover:text-gm-ink"
                                }`}>
                                {name === "html"
                                    ? engine === "tailwind"
                                        ? "index.html"
                                        : "index.html"
                                    : engine === "tailwind"
                                      ? "styles.css"
                                      : "style.css"}
                                {locked && <Lock className="h-3 w-3" aria-label={t("ws.locked")} />}
                            </button>
                        );
                    })}
                    <span className="text-gm-ink-dim ms-auto hidden pe-2 text-xs sm:block">{t("ws.shortcut")}</span>
                </div>
                <div id="editor-panel" role="tabpanel" aria-labelledby={`tab-${tab}`} style={{ height: editorHeight }}>
                    <CodeEditor
                        key={tab}
                        language={tab}
                        value={files[tab]}
                        readOnly={!canEdit}
                        label={tab === "html" ? t("ws.htmlEditor") : t("ws.cssEditor")}
                        onChange={value => onFiles({ ...files, [tab]: value })}
                        onSubmit={onSubmit}
                        className="h-full"
                    />
                </div>
            </div>

            <div className="fm-browser">
                <div className="border-gm-line bg-gm-night flex flex-wrap items-center gap-2 border-b-2 px-3 py-2">
                    <span className="flex gap-1.5" aria-hidden="true">
                        <span className="bg-gm-coral h-2.5 w-2.5 rounded-full" />
                        <span className="bg-gm-gold h-2.5 w-2.5 rounded-full" />
                        <span className="bg-gm-lime h-2.5 w-2.5 rounded-full" />
                    </span>
                    <span className="text-gm-ink-soft text-sm font-semibold">{t("ws.preview")}</span>
                    <span className="font-code text-gm-ink-dim text-xs tabular-nums">{viewWidth}px</span>
                    {responsive && (
                        <div
                            role="group"
                            aria-label={t("ws.device")}
                            className="ms-auto flex flex-wrap items-center gap-1">
                            {DEVICES.map(({ id, width, icon: Icon }) => (
                                <button
                                    key={id}
                                    type="button"
                                    aria-pressed={viewWidth === width}
                                    onClick={() => setDevice(width)}
                                    className={`focus-visible:outline-gm-cyan flex min-h-9 cursor-pointer items-center gap-1.5 rounded-full px-3 text-xs font-bold transition-colors duration-150 focus-visible:outline-2 ${
                                        viewWidth === width
                                            ? "bg-gm-grape text-gm-ink"
                                            : "text-gm-ink-dim hover:text-gm-ink"
                                    }`}>
                                    <Icon className="h-4 w-4" aria-hidden="true" />
                                    {t(`ws.device.${id}`)}
                                </button>
                            ))}
                        </div>
                    )}
                </div>
                {error && (
                    <p
                        role="alert"
                        className="bg-gm-coral/15 text-gm-coral border-gm-coral-edge flex items-start gap-2 border-b-2 px-3 py-2 text-sm">
                        <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                        {/* The compiler's own message is code; ours is a sentence in the learner's language. */}
                        <span className={`min-w-0 break-words ${error.same ? "font-code" : ""}`}>
                            {error.same ? error.en : <RichText text={pick(error)} />}
                        </span>
                    </p>
                )}
                <Preview
                    engine={engine}
                    files={files}
                    width={viewWidth}
                    height={previewHeight}
                    title={t("ws.previewTitle")}
                    handle={previewRef}
                    onError={setError}
                />
            </div>
        </div>
    );
}
