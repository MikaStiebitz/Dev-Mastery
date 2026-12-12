"use client";

import { useId, useState } from "react";

import { CopyButton } from "~/components/CopyButton";
import { useI18n } from "~/contexts/LanguageContext";
import { contrastRatio, fluidClamp, judgeContrast, parseHex } from "~/lib/color";

function Field({ label, children }: { label: string; children: React.ReactNode }) {
    return (
        <label className="grid gap-1 text-sm font-semibold">
            <span className="text-gm-ink-soft">{label}</span>
            {children}
        </label>
    );
}

const INPUT =
    "border-gm-line bg-gm-void text-gm-ink focus-visible:outline-gm-cyan min-h-11 w-full rounded-[6px] border-2 px-3 text-base tabular-nums focus-visible:outline-3 focus-visible:outline-offset-2";

function Verdict({ ok, label }: { ok: boolean; label: string }) {
    const { t } = useI18n();
    return (
        <li
            className={`flex items-center justify-between gap-2 rounded-lg border-2 px-3 py-1.5 text-sm ${ok ? "border-gm-lime-edge text-gm-lime" : "border-gm-coral-edge text-gm-coral"}`}>
            <span>{label}</span>
            <strong>{ok ? t("tools.pass") : t("tools.fail")}</strong>
        </li>
    );
}

/** Two colours in, the WCAG contrast ratio and what it passes out. */
export function ContrastChecker() {
    const { t, language } = useI18n();
    const [text, setText] = useState("#6b625a");
    const [background, setBackground] = useState("#ffffff");
    const a = parseHex(text);
    const b = parseHex(background);
    const verdict = a && b ? judgeContrast(contrastRatio(a, b)) : null;
    const id = useId();
    return (
        <section className="gm-panel grid gap-4 p-4 sm:p-5" aria-labelledby={`${id}-title`}>
            <h2 id={`${id}-title`} className="font-display text-gm-ink text-xl">
                {t("tools.contrast.title")}
            </h2>
            <div className="grid gap-3 sm:grid-cols-2">
                <Field label={t("tools.contrast.text")}>
                    <span className="flex items-center gap-2">
                        <input
                            type="color"
                            aria-label={t("tools.contrast.text")}
                            value={a ? `#${a.map(v => v.toString(16).padStart(2, "0")).join("")}` : "#000000"}
                            onChange={event => setText(event.target.value)}
                            className="border-gm-line h-11 w-14 shrink-0 cursor-pointer rounded-[6px] border-2 bg-transparent"
                        />
                        <input
                            type="text"
                            value={text}
                            onChange={event => setText(event.target.value)}
                            aria-invalid={!a}
                            className={INPUT}
                            spellCheck={false}
                        />
                    </span>
                </Field>
                <Field label={t("tools.contrast.background")}>
                    <span className="flex items-center gap-2">
                        <input
                            type="color"
                            aria-label={t("tools.contrast.background")}
                            value={b ? `#${b.map(v => v.toString(16).padStart(2, "0")).join("")}` : "#ffffff"}
                            onChange={event => setBackground(event.target.value)}
                            className="border-gm-line h-11 w-14 shrink-0 cursor-pointer rounded-[6px] border-2 bg-transparent"
                        />
                        <input
                            type="text"
                            value={background}
                            onChange={event => setBackground(event.target.value)}
                            aria-invalid={!b}
                            className={INPUT}
                            spellCheck={false}
                        />
                    </span>
                </Field>
            </div>
            <div className="grid gap-4 sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] sm:items-start">
                <p
                    className="border-gm-line rounded-[0.8rem] border-2 p-4 text-lg font-semibold"
                    style={{ color: a ? text : undefined, background: b ? background : undefined }}>
                    {t("tools.contrast.sample")}
                </p>
                {verdict ? (
                    <div aria-live="polite">
                        <p className="font-display text-gm-ink text-3xl tabular-nums">
                            {verdict.ratio.toLocaleString(language, {
                                minimumFractionDigits: 1,
                                maximumFractionDigits: 1,
                            })}
                            :1
                        </p>
                        <ul className="mt-2 grid gap-1.5">
                            <Verdict ok={verdict.aa} label={t("tools.contrast.aa")} />
                            <Verdict ok={verdict.aaa} label={t("tools.contrast.aaa")} />
                            <Verdict ok={verdict.aaLarge} label={t("tools.contrast.aaLarge")} />
                        </ul>
                    </div>
                ) : (
                    <p role="alert" className="text-gm-coral text-sm">
                        {t("tools.contrast.invalid")}
                    </p>
                )}
            </div>
        </section>
    );
}

/** Two sizes and two widths in, a ready `clamp()` out. */
export function FluidTypeTool() {
    const { t } = useI18n();
    const [min, setMin] = useState(16);
    const [max, setMax] = useState(24);
    const [from, setFrom] = useState(320);
    const [to, setTo] = useState(1200);
    const value = fluidClamp(min, max, from, to);
    const id = useId();
    const number = (setter: (value: number) => void) => (event: React.ChangeEvent<HTMLInputElement>) =>
        setter(Number(event.target.value));
    return (
        <section className="gm-panel grid gap-4 p-4 sm:p-5" aria-labelledby={`${id}-title`}>
            <h2 id={`${id}-title`} className="font-display text-gm-ink text-xl">
                {t("tools.fluid.title")}
            </h2>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                <Field label={t("tools.fluid.min")}>
                    <input
                        type="number"
                        inputMode="decimal"
                        min={1}
                        value={min}
                        onChange={number(setMin)}
                        className={INPUT}
                    />
                </Field>
                <Field label={t("tools.fluid.max")}>
                    <input
                        type="number"
                        inputMode="decimal"
                        min={1}
                        value={max}
                        onChange={number(setMax)}
                        className={INPUT}
                    />
                </Field>
                <Field label={t("tools.fluid.from")}>
                    <input
                        type="number"
                        inputMode="numeric"
                        min={1}
                        value={from}
                        onChange={number(setFrom)}
                        className={INPUT}
                    />
                </Field>
                <Field label={t("tools.fluid.to")}>
                    <input
                        type="number"
                        inputMode="numeric"
                        min={1}
                        value={to}
                        onChange={number(setTo)}
                        className={INPUT}
                    />
                </Field>
            </div>
            {value ? (
                <div className="grid gap-3" aria-live="polite">
                    <pre className="gm-inset overflow-x-auto p-3 [font-family:var(--font-code)] text-sm" tabIndex={0}>
                        <code>{`font-size: ${value};`}</code>
                    </pre>
                    <div>
                        <CopyButton text={`font-size: ${value};`} />
                    </div>
                    <p className="text-gm-ink-soft text-sm" style={{ fontSize: value }}>
                        {t("tools.fluid.sample")}
                    </p>
                </div>
            ) : (
                <p role="alert" className="text-gm-coral text-sm">
                    {t("tools.fluid.invalid")}
                </p>
            )}
        </section>
    );
}
