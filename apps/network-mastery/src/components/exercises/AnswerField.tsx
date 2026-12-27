"use client";

import { Check, X } from "lucide-react";
import { useId } from "react";

import { RichText } from "~/components/RichText";
import { useI18n } from "~/contexts/LanguageContext";

/** A typed answer: label, a monospace field, and a tick or cross once it was checked. */
export function AnswerField({
    label,
    value,
    onChange,
    state,
    disabled,
    placeholder,
    hint,
    inputMode = "text",
    wide,
}: {
    label: string;
    value: string;
    onChange: (value: string) => void;
    state: "right" | "wrong" | null;
    disabled?: boolean;
    placeholder?: string;
    /** Shown under a wrong answer. */
    hint?: string;
    /** "decimal" only where nothing but numbers and dots is typed: the number pad of an iPhone has no slash. */
    inputMode?: "text" | "decimal" | "numeric";
    wide?: boolean;
}) {
    const { t } = useI18n();
    const id = useId();
    const border = state === "right" ? "!border-gm-lime-edge" : state === "wrong" ? "!border-gm-coral" : "";
    return (
        <div className={`grid content-start gap-1 ${wide ? "sm:col-span-2" : ""}`}>
            <label htmlFor={id} className="text-gm-ink-soft text-sm font-semibold [overflow-wrap:anywhere]">
                <RichText text={label} />
            </label>
            <div dir="ltr" className="relative">
                <input
                    id={id}
                    value={value}
                    onChange={event => onChange(event.target.value)}
                    disabled={disabled}
                    placeholder={placeholder}
                    inputMode={inputMode}
                    autoComplete="off"
                    autoCapitalize="off"
                    spellCheck={false}
                    aria-invalid={state === "wrong" || undefined}
                    className={`gm-field w-full pe-9 font-[family-name:var(--font-code)] ${border}`}
                />
                {state && (
                    <span className="pointer-events-none absolute inset-y-0 end-3 flex items-center">
                        {state === "right" ? (
                            <Check className="text-gm-lime h-4 w-4" strokeWidth={3} aria-label={t("quiz.correct")} />
                        ) : (
                            <X className="text-gm-coral h-4 w-4" strokeWidth={3} aria-label={t("quiz.wrong")} />
                        )}
                    </span>
                )}
            </div>
            {state === "wrong" && hint && (
                <p className="text-gm-gold text-sm leading-snug">
                    <RichText text={hint} />
                </p>
            )}
        </div>
    );
}
