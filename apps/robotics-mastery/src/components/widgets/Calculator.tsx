"use client";

import { usesDecimalComma } from "@mastery/i18n/numbers";
import { Calculator as CalculatorIcon, Check, ChevronDown, Copy, Delete } from "lucide-react";
import { useId, useRef, useState } from "react";

import { useI18n } from "~/contexts/LanguageContext";
import { evaluate, formatNumber, type AngleMode, type CalcResult } from "~/lib/calc";

const KEYS: readonly { label: string; insert: string; wide?: boolean; tone?: "op" | "fn" }[] = [
    { label: "sin", insert: "sin(", tone: "fn" },
    { label: "cos", insert: "cos(", tone: "fn" },
    { label: "tan", insert: "tan(", tone: "fn" },
    { label: "√", insert: "sqrt(", tone: "fn" },
    { label: "x²", insert: "^2", tone: "fn" },
    { label: "asin", insert: "asin(", tone: "fn" },
    { label: "acos", insert: "acos(", tone: "fn" },
    { label: "atan", insert: "atan(", tone: "fn" },
    { label: "atan2", insert: "atan2(", tone: "fn" },
    { label: "^", insert: "^", tone: "fn" },
    { label: "7", insert: "7" },
    { label: "8", insert: "8" },
    { label: "9", insert: "9" },
    { label: "(", insert: "(", tone: "op" },
    { label: ")", insert: ")", tone: "op" },
    { label: "4", insert: "4" },
    { label: "5", insert: "5" },
    { label: "6", insert: "6" },
    { label: "×", insert: "*", tone: "op" },
    { label: "÷", insert: "/", tone: "op" },
    { label: "1", insert: "1" },
    { label: "2", insert: "2" },
    { label: "3", insert: "3" },
    { label: "+", insert: "+", tone: "op" },
    { label: "−", insert: "-", tone: "op" },
    { label: "0", insert: "0" },
    { label: ".", insert: "." },
    { label: "π", insert: "pi", tone: "fn" },
    { label: ";", insert: "; ", tone: "op" },
    { label: "ans", insert: "ans", tone: "fn" },
];

/**
 * A scientific calculator for the exercises that need one: sin, cos, atan2, roots and powers, a
 * degree/radian switch, the last result as `ans` and a short history. It never uses `eval`
 * (`lib/calc.ts` parses the expression).
 */
export function Calculator({ defaultOpen = false }: { defaultOpen?: boolean }) {
    const { t, language } = useI18n();
    const id = useId();
    const inputRef = useRef<HTMLInputElement>(null);
    const [open, setOpen] = useState(defaultOpen);
    const [expression, setExpression] = useState("");
    const [mode, setMode] = useState<AngleMode>("deg");
    const [ans, setAns] = useState(0);
    const [history, setHistory] = useState<{ expression: string; value: number }[]>([]);
    const [copied, setCopied] = useState(false);

    /** The sign the language writes; the calculator reads both. */
    const decimal = usesDecimalComma(language) ? "," : ".";
    const preview: CalcResult = evaluate(expression, mode, { ans });

    const insert = (text: string) => {
        const input = inputRef.current;
        const start = input?.selectionStart ?? expression.length;
        const end = input?.selectionEnd ?? expression.length;
        const next = expression.slice(0, start) + text + expression.slice(end);
        setExpression(next);
        requestAnimationFrame(() => {
            input?.focus();
            input?.setSelectionRange(start + text.length, start + text.length);
        });
    };

    const commit = () => {
        if (!preview.ok) return;
        setHistory(items => [{ expression, value: preview.value }, ...items].slice(0, 5));
        setAns(preview.value);
        setExpression(formatNumber(preview.value, "en", 10));
    };

    const copy = async (value: number) => {
        try {
            await navigator.clipboard.writeText(formatNumber(value, language, 10));
            setCopied(true);
            setTimeout(() => setCopied(false), 1500);
        } catch {
            // Clipboard blocked: the number is on screen anyway.
        }
    };

    return (
        <section className="gm-inset overflow-hidden" aria-label={t("calc.title")}>
            <button
                type="button"
                onClick={() => setOpen(value => !value)}
                aria-expanded={open}
                aria-controls={`${id}-panel`}
                className="text-gm-ink hover:bg-gm-deep focus-visible:outline-gm-cyan flex min-h-11 w-full cursor-pointer items-center gap-2 px-3.5 py-2 text-start text-sm font-bold focus-visible:outline-3 focus-visible:-outline-offset-3">
                <CalculatorIcon className="text-gm-cyan h-4 w-4" aria-hidden="true" />
                <span className="flex-1">{t("calc.title")}</span>
                <ChevronDown
                    className={`h-4 w-4 transition-transform ${open ? "rotate-180" : ""}`}
                    aria-hidden="true"
                />
            </button>
            {open && (
                <div id={`${id}-panel`} dir="ltr" className="border-gm-line grid gap-3 border-t-2 p-3.5">
                    <div className="grid gap-1">
                        <label htmlFor={`${id}-expr`} className="sr-only">
                            {t("calc.expression")}
                        </label>
                        <input
                            ref={inputRef}
                            id={`${id}-expr`}
                            value={expression}
                            onChange={event => setExpression(event.target.value)}
                            onKeyDown={event => {
                                if (event.key === "Enter") {
                                    event.preventDefault();
                                    commit();
                                }
                            }}
                            placeholder="atan2(3; 4)"
                            inputMode="text"
                            autoComplete="off"
                            spellCheck={false}
                            className="gm-field text-end font-[family-name:var(--font-code)] text-lg"
                        />
                        <p className="flex min-h-10 items-center justify-end gap-2 text-sm" aria-live="polite">
                            {expression.trim() === "" ? (
                                <span dir="auto" className="text-gm-ink-dim">
                                    {t("calc.help")}
                                </span>
                            ) : preview.ok ? (
                                <>
                                    <span className="text-gm-ink-dim">=</span>
                                    <output className="text-gm-cyan font-[family-name:var(--font-code)] text-base font-bold tabular-nums">
                                        {formatNumber(preview.value, language, 8)}
                                    </output>
                                    <button
                                        type="button"
                                        onClick={() => copy(preview.value)}
                                        aria-label={t("calc.copy")}
                                        className="text-gm-ink-soft hover:text-gm-ink focus-visible:outline-gm-cyan inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-md focus-visible:outline-2">
                                        {copied ? (
                                            <Check className="h-4 w-4" aria-hidden="true" />
                                        ) : (
                                            <Copy className="h-4 w-4" aria-hidden="true" />
                                        )}
                                    </button>
                                </>
                            ) : (
                                <span dir="auto" className="text-gm-coral">
                                    {t(`calc.error.${preview.error}`)}
                                </span>
                            )}
                        </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                        <div
                            role="group"
                            aria-label={t("calc.angleMode")}
                            className="border-gm-line inline-flex rounded-full border-2 p-0.5">
                            {(["deg", "rad"] as const).map(option => (
                                <button
                                    key={option}
                                    type="button"
                                    aria-pressed={mode === option}
                                    onClick={() => setMode(option)}
                                    className={`focus-visible:outline-gm-cyan min-h-10 cursor-pointer rounded-full px-3.5 text-xs font-bold focus-visible:outline-2 ${
                                        mode === option
                                            ? "bg-gm-cyan text-gm-void"
                                            : "text-gm-ink-soft hover:text-gm-ink"
                                    }`}>
                                    {t(`calc.${option}`)}
                                </button>
                            ))}
                        </div>
                        <span className="flex-1" />
                        <button
                            type="button"
                            onClick={() => setExpression(expression.slice(0, -1))}
                            aria-label={t("calc.back")}
                            className="btn-arcade btn-arcade-night btn-arcade-sm">
                            <Delete className="h-4 w-4" aria-hidden="true" />
                        </button>
                        <button
                            type="button"
                            onClick={() => setExpression("")}
                            className="btn-arcade btn-arcade-night btn-arcade-sm">
                            {t("calc.clear")}
                        </button>
                    </div>

                    <div className="grid grid-cols-5 gap-1.5">
                        {KEYS.map(key => (
                            <button
                                key={key.label}
                                type="button"
                                onClick={() => insert(key.label === "." ? decimal : key.insert)}
                                className={`focus-visible:outline-gm-cyan min-h-10 cursor-pointer rounded-[0.7rem] border-2 font-[family-name:var(--font-code)] text-sm font-bold focus-visible:outline-3 ${
                                    key.tone === "fn"
                                        ? "border-gm-grape-edge bg-gm-deep text-gm-grape-hi hover:border-gm-grape-hi"
                                        : key.tone === "op"
                                          ? "border-gm-line bg-gm-deep text-gm-cyan hover:border-gm-cyan-edge"
                                          : "border-gm-line bg-gm-night text-gm-ink hover:border-gm-grape-hi"
                                }`}>
                                {key.label === "." ? decimal : key.label}
                            </button>
                        ))}
                    </div>
                    <button
                        type="button"
                        onClick={commit}
                        disabled={!preview.ok}
                        className="btn-arcade btn-arcade-lime btn-arcade-sm w-full">
                        =
                    </button>

                    {history.length > 0 && (
                        <div>
                            <h4 dir="auto" className="text-gm-ink-dim text-xs font-bold tracking-wide uppercase">
                                {t("calc.history")}
                            </h4>
                            <ul className="mt-1 grid gap-0.5">
                                {history.map((item, index) => (
                                    <li key={index}>
                                        <button
                                            type="button"
                                            onClick={() => insert(formatNumber(item.value, "en", 10))}
                                            className="hover:bg-gm-deep focus-visible:outline-gm-cyan flex min-h-10 w-full cursor-pointer items-center justify-between gap-3 rounded-md px-2 py-1 text-start font-[family-name:var(--font-code)] text-xs focus-visible:outline-2">
                                            <span className="text-gm-ink-dim truncate">{item.expression}</span>
                                            <span className="text-gm-ink tabular-nums">
                                                {formatNumber(item.value, language, 8)}
                                            </span>
                                        </button>
                                    </li>
                                ))}
                            </ul>
                        </div>
                    )}
                </div>
            )}
        </section>
    );
}
