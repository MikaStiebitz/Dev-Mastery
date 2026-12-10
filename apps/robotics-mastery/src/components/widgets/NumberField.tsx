"use client";

import { useId } from "react";

import { RichText } from "~/components/RichText";
import { useI18n } from "~/contexts/LanguageContext";
import { formatNumber } from "~/lib/calc";
import { readNumber } from "~/lib/exercises";

/**
 * A number input. With `expressions`, it takes anything the calculator understands and shows
 * what it evaluates to; without, a plain number (dot or comma). `state` colours the border after a check.
 */
export function NumberField({
    label,
    value,
    onChange,
    unit,
    expressions,
    state,
    disabled,
    compact,
}: {
    label: string;
    value: string;
    onChange: (value: string) => void;
    unit?: string;
    expressions: boolean;
    state?: "right" | "wrong" | null;
    disabled?: boolean;
    compact?: boolean;
}) {
    const { t, language } = useI18n();
    const id = useId();
    const parsed = readNumber(value, expressions);
    const plainNumber = /^\s*[-+−]?\d*[.,]?\d*\s*$/.test(value);
    const border =
        state === "right" ? "border-gm-lime-edge!" : state === "wrong" ? "border-gm-coral-edge!" : "";
    return (
        <div className="grid gap-1">
            <label htmlFor={id} className={`text-gm-ink ${compact ? "text-sm font-semibold" : "leading-snug"}`}>
                <RichText text={label} />
            </label>
            <div className="flex items-center gap-2">
                <input
                    id={id}
                    value={value}
                    onChange={event => onChange(event.target.value)}
                    disabled={disabled}
                    inputMode={expressions ? "text" : "decimal"}
                    autoComplete="off"
                    spellCheck={false}
                    aria-invalid={state === "wrong" || undefined}
                    aria-describedby={`${id}-hint`}
                    className={`gm-field max-w-56 font-[family-name:var(--font-code)] tabular-nums ${border}`}
                />
                {unit && <span className="text-gm-ink-soft font-[family-name:var(--font-code)] text-sm font-semibold">{unit}</span>}
            </div>
            <p id={`${id}-hint`} className="text-gm-ink-dim min-h-5 text-xs tabular-nums">
                {value.trim() === ""
                    ? expressions
                        ? t("number.hintExpr")
                        : ""
                    : !parsed.ok
                      ? t(expressions ? "number.invalidExpr" : "number.invalid")
                      : expressions && !plainNumber
                        ? `= ${formatNumber(parsed.value, language, 6)}${unit ? ` ${unit}` : ""}`
                        : ""}
            </p>
        </div>
    );
}
