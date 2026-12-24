"use client";

import { hasRightToLeft } from "@mastery/i18n/bidi";
import { Check, Minus, Plus, X } from "lucide-react";
import { useId } from "react";

import { GluedUnits } from "~/components/RichText";
import { useI18n } from "~/contexts/LanguageContext";
import { formatNumber } from "~/lib/calc";

/**
 * A labelled slider with − / + buttons for exact steps (touch and keyboard friendly) and the
 * current value. `format` turns the value into its display ("42°", "1.5 kΩ").
 */
export function Slider({
    label,
    value,
    min,
    max,
    step,
    onChange,
    format,
    language,
    disabled,
}: {
    label: string;
    value: number;
    min: number;
    max: number;
    step: number;
    onChange: (value: number) => void;
    format?: (value: number) => string;
    language: string;
    disabled?: boolean;
}) {
    const id = useId();
    const clamp = (next: number) => Math.min(max, Math.max(min, Math.round(next / step) * step));
    const shown = format ? format(value) : formatNumber(value, language, 4);
    return (
        <div className="grid gap-1.5">
            <div className="flex items-baseline justify-between gap-3">
                <label htmlFor={id} className="text-gm-ink-soft text-sm font-semibold">
                    {label}
                </label>
                <output
                    htmlFor={id}
                    className="text-gm-cyan font-[family-name:var(--font-code)] text-sm font-bold tabular-nums">
                    {shown}
                </output>
            </div>
            {/* Smaller to the left, larger to the right, like the axes the values belong to. */}
            <div dir="ltr" className="flex items-center gap-2">
                <button
                    type="button"
                    disabled={disabled || value <= min}
                    onClick={() => onChange(clamp(value - step))}
                    aria-label={`${label} −`}
                    className="border-gm-line text-gm-ink hover:border-gm-grape-hi focus-visible:outline-gm-cyan flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-full border-2 focus-visible:outline-3 disabled:cursor-not-allowed disabled:opacity-35">
                    <Minus className="h-4 w-4" aria-hidden="true" />
                </button>
                <input
                    id={id}
                    type="range"
                    min={min}
                    max={max}
                    step={step}
                    value={value}
                    disabled={disabled}
                    aria-valuetext={shown}
                    onChange={event => onChange(clamp(Number(event.target.value)))}
                    className="accent-gm-cyan h-10 min-w-0 flex-1 cursor-pointer disabled:cursor-not-allowed"
                />
                <button
                    type="button"
                    disabled={disabled || value >= max}
                    onClick={() => onChange(clamp(value + step))}
                    aria-label={`${label} +`}
                    className="border-gm-line text-gm-ink hover:border-gm-grape-hi focus-visible:outline-gm-cyan flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-full border-2 focus-visible:outline-3 disabled:cursor-not-allowed disabled:opacity-35">
                    <Plus className="h-4 w-4" aria-hidden="true" />
                </button>
            </div>
        </div>
    );
}

/** The requirements of an exercise with a tick or a cross each (or neutral before the first check). */
export function Requirements({
    items,
    title,
}: {
    items: readonly { id: string; label: string; ok: boolean | null; detail?: string }[];
    title: string;
}) {
    const { t } = useI18n();
    return (
        <section className="gm-inset p-3.5" aria-label={title}>
            <h3 className="text-gm-ink-dim text-xs font-bold tracking-wide uppercase">{title}</h3>
            <ul className="mt-2 grid gap-1.5">
                {items.map(item => (
                    <li key={item.id} className="flex items-start gap-2 text-sm leading-snug">
                        <span
                            className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border-2 ${
                                item.ok === null
                                    ? "border-gm-line"
                                    : item.ok
                                      ? "border-gm-lime-edge bg-gm-lime text-gm-void"
                                      : "border-gm-coral-edge bg-gm-coral text-gm-void"
                            }`}
                            aria-hidden="true">
                            {item.ok === true && <Check className="h-3 w-3" strokeWidth={3.5} />}
                            {item.ok === false && <X className="h-3 w-3" strokeWidth={3.5} />}
                        </span>
                        <span className="min-w-0">
                            <span className="text-gm-ink">
                                <GluedUnits text={item.label} />
                            </span>
                            {item.detail && (
                                <span className="text-gm-ink-dim block text-xs tabular-nums">{item.detail}</span>
                            )}
                            {item.ok !== null && (
                                <span className="sr-only">
                                    {" "}
                                    ({t(item.ok ? "exercise.req.met" : "exercise.req.unmet")})
                                </span>
                            )}
                        </span>
                    </li>
                ))}
            </ul>
        </section>
    );
}

/** A row of label/value pairs, like the readout of a measuring device. */
export function Readout({ items }: { items: readonly { label: string; value: string; tone?: string }[] }) {
    return (
        <dl className="grid grid-cols-[repeat(auto-fit,minmax(8.5rem,1fr))] gap-2">
            {items.map(item => (
                <div key={item.label} className="bg-gm-deep border-gm-line rounded-[0.8rem] border-2 px-3 py-2">
                    {/* Not "auto": "p در T" begins with a Latin letter and is a Persian label all the same. */}
                    <dt
                        dir={hasRightToLeft(item.label) ? "rtl" : "ltr"}
                        className="text-gm-ink-dim text-xs font-semibold break-words rtl:text-right">
                        {item.label}
                    </dt>
                    <dd
                        className={`font-[family-name:var(--font-code)] text-base font-bold tabular-nums rtl:text-right ${item.tone ?? "text-gm-ink"}`}>
                        {item.value}
                    </dd>
                </div>
            ))}
        </dl>
    );
}
