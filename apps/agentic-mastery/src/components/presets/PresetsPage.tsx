"use client";

import { ProBadge, ProGate, proPageHref, useProLock } from "@mastery/account/Pro";
import { Button } from "@mastery/ui/button";
import { Check, Copy, Download, Gem } from "lucide-react";
import { useEffect, useState } from "react";

import {
    PRESET_KINDS,
    PRESET_STACKS,
    PRESET_STACK_NAMES,
    PRESET_TOOLS,
    PRESET_TOOL_NAMES,
    PRESETS,
    PRESETS_CHECKED,
    type Preset,
    type PresetStack,
    type PresetTool,
} from "~/content/presets";
import { useI18n } from "~/contexts/LanguageContext";
import { buildBundle, filesFor, presetsFor, type PresetFile } from "~/lib/presets";
import { buildZip } from "~/lib/zip";

import { Chip } from "../directory/DirectoryPage";
import { PageLayout } from "../layout/PageLayout";
import { RichText } from "../RichText";

const FIRST_EXTRAS = ["skill-commit", "permissions-safe", "mcp-docs"];

function CopyButton({ file }: { file: PresetFile }) {
    const { t } = useI18n();
    const [copied, setCopied] = useState(false);
    return (
        <button
            type="button"
            aria-label={`${t("presets.copy")}: ${file.path}`}
            onClick={() => {
                // If the browser refuses the clipboard, the file stays visible to select by hand.
                void navigator.clipboard
                    ?.writeText(file.content)
                    .then(() => {
                        setCopied(true);
                        window.setTimeout(() => setCopied(false), 1500);
                    })
                    .catch(() => undefined);
            }}
            className="text-gm-ink-dim hover:text-gm-ink focus-visible:outline-gm-cyan inline-flex min-h-8 shrink-0 cursor-pointer items-center gap-1 rounded-lg px-2 text-xs font-semibold focus-visible:outline-3 focus-visible:outline-offset-2">
            {copied ? (
                <Check className="h-3.5 w-3.5" aria-hidden="true" />
            ) : (
                <Copy className="h-3.5 w-3.5" aria-hidden="true" />
            )}
            {copied ? t("presets.copied") : t("presets.copy")}
        </button>
    );
}

function FileBlock({ file }: { file: PresetFile }) {
    return (
        <pre
            tabIndex={0}
            className="bg-gm-void border-gm-line text-gm-ink focus-visible:outline-gm-cyan max-h-80 overflow-auto rounded-[0.75rem] border p-3 [font-family:var(--font-code)] text-xs leading-relaxed focus-visible:outline-3">
            <code>{file.content}</code>
        </pre>
    );
}

function PresetCard({
    preset,
    tool,
    lock,
    proHref,
}: {
    preset: Preset;
    tool: PresetTool;
    lock: "open" | "locked" | "pending";
    proHref: string;
}) {
    const { t, pick } = useI18n();
    const file = filesFor(preset, tool)[0]!;
    const open = preset.free === true || lock === "open";
    return (
        <article
            id={`preset-${preset.id}`}
            className="gm-panel flex h-full min-w-0 scroll-mt-24 flex-col gap-3 p-4 sm:p-5">
            <div className="flex flex-wrap items-center gap-2">
                <h4 className="text-gm-ink text-base leading-tight font-bold">{pick(preset.title)}</h4>
                {preset.free ? (
                    <span className="border-gm-lime-edge text-gm-lime rounded-full border-2 px-2 py-0.5 text-[0.7rem] font-bold tracking-wide uppercase">
                        {t("presets.free")}
                    </span>
                ) : (
                    <ProBadge />
                )}
            </div>
            <p className="text-gm-ink-soft text-sm leading-relaxed">
                <RichText text={pick(preset.why)} />
            </p>
            <div className="mt-auto grid min-w-0 grid-cols-[minmax(0,1fr)] gap-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                    <code className="text-gm-ink-dim min-w-0 [font-family:var(--font-code)] text-xs break-all">
                        {file.path}
                    </code>
                    {open ? <CopyButton file={file} /> : null}
                </div>
                {open ? (
                    <details>
                        <summary className="text-gm-cyan focus-visible:outline-gm-cyan cursor-pointer rounded text-sm font-semibold focus-visible:outline-3">
                            {t("presets.show")}
                        </summary>
                        <div className="mt-2">
                            <FileBlock file={file} />
                        </div>
                    </details>
                ) : lock === "locked" ? (
                    <a
                        href={proHref}
                        className="text-gm-gold hover:text-gm-ink focus-visible:outline-gm-cyan inline-flex items-center gap-1.5 self-start rounded text-sm font-semibold underline-offset-4 hover:underline focus-visible:outline-3">
                        <Gem className="h-3.5 w-3.5" aria-hidden="true" />
                        {t("presets.locked")}
                    </a>
                ) : null}
            </div>
        </article>
    );
}

function download(files: readonly PresetFile[], name: string) {
    const url = URL.createObjectURL(new Blob([buildZip(files)], { type: "application/zip" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = name;
    link.click();
    URL.revokeObjectURL(url);
}

/** The preset library and, for Pro, the generator that puts a whole set of files together. */
export function PresetsPage() {
    const { t, pick, language } = useI18n();
    const [tool, setTool] = useState<PresetTool>("claude-code");
    const [stack, setStack] = useState<PresetStack>("next-ts");
    const [extras, setExtras] = useState<ReadonlySet<string>>(() => new Set(FIRST_EXTRAS));
    const lock = useProLock(true);
    const [proHref, setProHref] = useState("https://devmastery.org/pro");
    useEffect(() => setProHref(proPageHref(window.location.pathname)), []);

    const usable = presetsFor(tool);
    const picked = usable.filter(preset =>
        preset.kind === "instructions" ? preset.stack === stack : extras.has(preset.id),
    );
    const files = buildBundle(picked, tool);
    const toggle = (id: string) =>
        setExtras(current => {
            const next = new Set(current);
            if (!next.delete(id)) next.add(id);
            return next;
        });
    const checked = new Date(`${PRESETS_CHECKED}T12:00:00Z`).toLocaleDateString(language, {
        day: "numeric",
        month: "long",
        year: "numeric",
        timeZone: "UTC",
    });

    return (
        <PageLayout>
            <div className="container mx-auto grid max-w-6xl grid-cols-[minmax(0,1fr)] gap-10 px-4 py-8 sm:py-12">
                <header className="grid gap-3">
                    <p className="text-gm-cyan text-sm font-bold tracking-widest uppercase">{t("presets.kicker")}</p>
                    <h1 className="font-display text-gm-ink text-[clamp(2rem,5vw,3.25rem)] leading-[1.05] [text-wrap:balance]">
                        {t("presets.title")}
                    </h1>
                    <p className="text-gm-ink-soft max-w-3xl text-lg leading-relaxed">{t("presets.lead")}</p>
                    <p className="text-gm-ink-dim max-w-3xl text-sm leading-relaxed">
                        {t("presets.checked", { date: checked })}
                    </p>
                    <div className="flex flex-wrap items-center gap-2 pt-2">
                        <div role="group" aria-label={t("presets.tool")} className="flex flex-wrap gap-2">
                            {PRESET_TOOLS.map(id => (
                                <Chip key={id} pressed={tool === id} onClick={() => setTool(id)}>
                                    {PRESET_TOOL_NAMES[id]}
                                </Chip>
                            ))}
                        </div>
                        <a
                            href="#generator"
                            className="text-gm-cyan hover:text-gm-ink ms-auto text-sm font-semibold underline underline-offset-4">
                            {t("presets.generator")}
                        </a>
                    </div>
                    {tool !== "claude-code" ? (
                        <p className="text-gm-ink-dim text-sm">{t("presets.claudeOnly")}</p>
                    ) : null}
                </header>

                <section aria-labelledby="library-title" className="grid gap-8">
                    <h2 id="library-title" className="sr-only">
                        {t("presets.library")}
                    </h2>
                    {PRESET_KINDS.map(kind => {
                        const list = usable.filter(preset => preset.kind === kind);
                        if (!list.length) return null;
                        return (
                            <div key={kind} className="grid gap-3">
                                <h3 className="font-display text-gm-ink text-xl">{t(`presets.kind.${kind}`)}</h3>
                                <ul className="grid grid-cols-[minmax(0,1fr)] gap-4 md:grid-cols-2">
                                    {list.map(preset => (
                                        <li key={preset.id} className="min-w-0">
                                            <PresetCard preset={preset} tool={tool} lock={lock} proHref={proHref} />
                                        </li>
                                    ))}
                                </ul>
                            </div>
                        );
                    })}
                </section>

                <section id="generator" aria-labelledby="generator-title" className="grid scroll-mt-24 gap-5">
                    <div className="grid gap-2">
                        <h2 id="generator-title" className="font-display text-gm-ink flex items-center gap-2 text-2xl">
                            {t("presets.generator")}
                            <ProBadge />
                        </h2>
                        <p className="text-gm-ink-soft max-w-3xl leading-relaxed">{t("presets.generator.lead")}</p>
                    </div>
                    <div className="grid gap-2">
                        <p className="text-gm-ink text-sm font-semibold">{t("presets.stack")}</p>
                        <div role="group" aria-label={t("presets.stack")} className="flex flex-wrap gap-2">
                            {PRESET_STACKS.map(id => (
                                <Chip key={id} pressed={stack === id} onClick={() => setStack(id)}>
                                    {PRESET_STACK_NAMES[id]}
                                </Chip>
                            ))}
                        </div>
                    </div>
                    <fieldset className="grid gap-2">
                        <legend className="text-gm-ink mb-2 text-sm font-semibold">{t("presets.extras")}</legend>
                        <div className="grid grid-cols-[minmax(0,1fr)] gap-x-6 gap-y-1 sm:grid-cols-2">
                            {PRESETS.filter(preset => preset.kind !== "instructions" && usable.includes(preset)).map(
                                preset => (
                                    <label
                                        key={preset.id}
                                        className="text-gm-ink-soft flex min-h-9 cursor-pointer items-center gap-2 text-sm">
                                        <input
                                            type="checkbox"
                                            checked={extras.has(preset.id)}
                                            onChange={() => toggle(preset.id)}
                                            className="accent-gm-gold h-4 w-4 shrink-0"
                                        />
                                        {pick(preset.title)}
                                    </label>
                                ),
                            )}
                        </div>
                    </fieldset>
                    <ProGate locked text={{ label: "Pro", title: t("presets.lock.title") }}>
                        <div className="grid gap-4">
                            <div className="flex flex-wrap items-center gap-3">
                                <Button
                                    type="button"
                                    onClick={() => download(files, `agent-presets-${tool}-${stack}.zip`)}>
                                    <Download className="h-4 w-4" aria-hidden="true" />
                                    {t("presets.download")}
                                </Button>
                                <p className="text-gm-ink-dim max-w-xl text-sm leading-relaxed">
                                    {t("presets.overwrite")}
                                </p>
                            </div>
                            <ul
                                aria-label={t("presets.files", { count: files.length })}
                                className="grid grid-cols-[minmax(0,1fr)] gap-4">
                                {files.map(file => (
                                    <li key={file.path} className="grid min-w-0 grid-cols-[minmax(0,1fr)] gap-2">
                                        <div className="flex flex-wrap items-center justify-between gap-2">
                                            <code className="text-gm-ink [font-family:var(--font-code)] text-sm font-semibold break-all">
                                                {file.path}
                                            </code>
                                            <CopyButton file={file} />
                                        </div>
                                        <FileBlock file={file} />
                                    </li>
                                ))}
                            </ul>
                        </div>
                    </ProGate>
                </section>
            </div>
        </PageLayout>
    );
}
