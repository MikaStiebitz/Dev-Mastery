"use client";

import { useMemo, useRef } from "react";

import { RichText } from "~/components/RichText";
import { useI18n } from "~/contexts/LanguageContext";
import { stripLeftSide } from "~/lib/check";
import { toLatex, tryParse } from "~/lib/math/expr";

import { Tex } from "./Tex";

/** Keys for what is awkward to type on a phone; each inserts at the cursor. */
const KEYS: readonly { label: string; insert: string; tex?: string }[] = [
    { label: "^", insert: "^", tex: "x^{\\square}" },
    { label: "√", insert: "sqrt(", tex: "\\sqrt{\\square}" },
    { label: "/", insert: "/", tex: "\\tfrac{a}{b}" },
    { label: "π", insert: "pi", tex: "\\pi" },
    { label: "(", insert: "(" },
    { label: ")", insert: ")" },
];

export interface MathInputProps {
    value: string;
    onChange: (value: string) => void;
    /** Visible label before the field (inline math allowed); also the accessible name. */
    label?: string;
    ariaLabel: string;
    unit?: string;
    /** Shows the typed expression typeset under the field. */
    preview?: boolean;
    /** Adds the row of symbol keys. */
    keys?: boolean;
    invalid?: boolean;
    disabled?: boolean;
    placeholder?: string;
    onEnter?: () => void;
    wide?: boolean;
}

/**
 * A text field for a number or an expression, with a live typeset preview of what was read. Label, field
 * and unit read as one line of maths ("x = 5 cm"), and the keys show brackets: both stay left to right.
 */
export function MathInput({
    value,
    onChange,
    label,
    ariaLabel,
    unit,
    preview = false,
    keys = false,
    invalid,
    disabled,
    placeholder,
    onEnter,
    wide,
}: MathInputProps) {
    const { language, t } = useI18n();
    const inputRef = useRef<HTMLInputElement>(null);
    const rendered = useMemo(() => {
        if (!preview || value.trim() === "") return null;
        const node = tryParse(stripLeftSide(value));
        return node ? toLatex(node, language) : "";
    }, [preview, value, language]);

    const insert = (text: string) => {
        const input = inputRef.current;
        if (!input) return onChange(value + text);
        const start = input.selectionStart ?? value.length;
        const end = input.selectionEnd ?? value.length;
        const next = value.slice(0, start) + text + value.slice(end);
        onChange(next);
        requestAnimationFrame(() => {
            input.focus();
            input.setSelectionRange(start + text.length, start + text.length);
        });
    };

    return (
        <div className={`flex flex-col gap-2 ${wide ? "w-full" : ""}`}>
            <div dir="ltr" className="flex flex-wrap items-center gap-2 rtl:justify-end">
                {label && (
                    <span className="text-gm-ink font-semibold">
                        <RichText text={label} />
                    </span>
                )}
                <input
                    ref={inputRef}
                    type="text"
                    // Not "decimal": the iPhone's decimal pad has no minus and no slash, so -7 or 3/4
                    // could not be typed at all. The text keyboard has both one tap away.
                    inputMode="text"
                    autoComplete="off"
                    autoCapitalize="off"
                    autoCorrect="off"
                    spellCheck={false}
                    value={value}
                    disabled={disabled}
                    placeholder={placeholder}
                    aria-label={ariaLabel}
                    aria-invalid={invalid || undefined}
                    onChange={event => {
                        const input = event.target;
                        // A Persian semicolon would turn the whole line around: "-۱" would read "۱-".
                        if (input.value.includes("؛")) {
                            const caret = input.selectionStart;
                            input.value = input.value.replaceAll("؛", ";");
                            input.setSelectionRange(caret, caret);
                        }
                        onChange(input.value);
                    }}
                    onKeyDown={event => {
                        if (event.key === "Enter" && onEnter) {
                            event.preventDefault();
                            onEnter();
                        }
                    }}
                    className={`bg-gm-night text-gm-ink placeholder:text-gm-ink-dim focus-visible:outline-gm-cyan min-h-11 rounded-[0.7rem] border-2 px-3 py-2 [font-family:var(--font-code)] text-base focus-visible:outline-3 focus-visible:outline-offset-2 disabled:opacity-80 ${
                        invalid ? "border-gm-coral-edge" : "border-gm-line"
                    } ${wide ? "min-w-0 flex-1" : "w-36"}`}
                />
                {unit && <span className="text-gm-ink-soft text-sm">{unit}</span>}
            </div>
            {keys && !disabled && (
                <div
                    dir="ltr"
                    className="flex flex-wrap gap-1.5 rtl:justify-end"
                    aria-label={t("input.keys")}
                    role="group">
                    {KEYS.map(key => (
                        <button
                            key={key.label}
                            type="button"
                            onClick={() => insert(key.insert)}
                            className="border-gm-line bg-gm-night text-gm-ink-soft hover:border-gm-grape-hi hover:text-gm-ink focus-visible:outline-gm-cyan min-h-9 min-w-10 rounded-[0.6rem] border-2 px-2 text-sm font-semibold focus-visible:outline-2"
                            aria-label={t("input.insert", { symbol: key.label })}>
                            {key.tex ? <Tex tex={key.tex} /> : key.label}
                        </button>
                    ))}
                </div>
            )}
            {rendered !== null && (
                <p className="text-gm-ink-dim flex min-h-7 flex-wrap items-center gap-2 text-sm" aria-live="polite">
                    {rendered === "" ? (
                        <span className="text-gm-coral">{t("input.unreadable")}</span>
                    ) : (
                        <>
                            <span>{t("input.reads")}</span>
                            <Tex tex={rendered} className="text-gm-ink text-base" />
                        </>
                    )}
                </p>
            )}
        </div>
    );
}
