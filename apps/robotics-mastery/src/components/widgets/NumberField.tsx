"use client";

import { useId } from "react";

import { RichText } from "~/components/RichText";
import { useI18n } from "~/contexts/LanguageContext";
import { isolateFormulas } from "~/lib/bidi";
import { evaluate, formatNumber, plainInput } from "~/lib/calc";
import { readNumber } from "~/lib/exercises";

/**
 * A number input. With `expressions`, it takes anything the calculator understands and shows
 * what it evaluates to; without, a plain number (dot or comma). The unit may be typed along
 * ("50 mA", "0,05 A"). `state` colours the border after a check; Enter calls `onEnter`.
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
    onEnter,
}: {
    label: string;
    value: string;
    onChange: (value: string) => void;
    unit?: string;
    expressions: boolean;
    state?: "right" | "wrong" | "invalid" | null;
    disabled?: boolean;
    compact?: boolean;
    onEnter?: () => void;
}) {
    const { t, language } = useI18n();
    const id = useId();
    const parsed = readNumber(value, expressions, "deg", unit);
    // Say what the calculator stumbles over ("sin 30", "hypot(3,4)"), not only that it does.
    const calcProblem = (text: string) => {
        const result = evaluate(text);
        return !result.ok && (result.error === "paren" || result.error === "args" || result.error === "domain")
            ? t(`calc.error.${result.error}`)
            : t("number.invalidExpr");
    };
    const plainNumber = /^\s*[-+−–]?\d*[.,]?\d*\s*$/.test(plainInput(value));
    const border =
        state === "right"
            ? "border-gm-lime-edge!"
            : state === "wrong" || state === "invalid"
              ? "border-gm-coral-edge!"
              : "";
    const hint =
        value.trim() === ""
            ? expressions
                ? t("number.hintExpr")
                : ""
            : !parsed.ok
              ? parsed.reason === "unit" && unit
                  ? t("number.wrongUnit", { unit })
                  : expressions
                    ? calcProblem(value)
                    : t("number.invalid")
              : !plainNumber
                ? isolateFormulas(`= ${formatNumber(parsed.value, language, 6)}${unit ? ` ${unit}` : ""}`, language)
                : "";
    return (
        <div className="grid gap-1">
            <label htmlFor={id} className={`text-gm-ink ${compact ? "text-sm font-semibold" : "leading-snug"}`}>
                <RichText text={label} />
            </label>
            <div dir="ltr" className="flex items-center gap-2 rtl:justify-end">
                <input
                    id={id}
                    value={value}
                    onChange={event => onChange(event.target.value)}
                    onKeyDown={event => {
                        if (event.key === "Enter" && onEnter && !event.nativeEvent.isComposing) {
                            event.preventDefault();
                            onEnter();
                        }
                    }}
                    disabled={disabled}
                    inputMode={expressions ? "text" : "decimal"}
                    autoComplete="off"
                    spellCheck={false}
                    aria-invalid={state === "wrong" || state === "invalid" || undefined}
                    aria-describedby={`${id}-hint`}
                    className={`gm-field max-w-56 font-[family-name:var(--font-code)] tabular-nums ${border}`}
                />
                {unit && (
                    <span className="text-gm-ink-soft font-[family-name:var(--font-code)] text-sm font-semibold">
                        {unit}
                    </span>
                )}
            </div>
            <p
                id={`${id}-hint`}
                className={`min-h-5 text-xs tabular-nums ${state === "invalid" ? "text-gm-coral font-semibold" : "text-gm-ink-dim"}`}>
                {hint}
            </p>
        </div>
    );
}
