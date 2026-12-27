"use client";

import { localDecimal, usesDecimalComma } from "@mastery/i18n/numbers";
import { Calculator as CalculatorIcon, Delete, X } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";

import { useI18n } from "~/contexts/LanguageContext";
import { calculate, type CalcResult } from "~/lib/calculator";
import type { AngleMode } from "~/lib/math/expr";

const ANGLE_KEY = "math-mastery-calculator-angle";

interface Key {
    label: string;
    /** What it types; a function name opens its bracket. */
    insert?: string;
    action?: "equals" | "clear" | "delete" | "ans" | "decimal";
    tone?: "op" | "fn" | "go" | "danger";
    name?: string;
}

const KEYS: readonly Key[] = [
    { label: "sin", insert: "sin(", tone: "fn" },
    { label: "cos", insert: "cos(", tone: "fn" },
    { label: "tan", insert: "tan(", tone: "fn" },
    { label: "ln", insert: "ln(", tone: "fn" },
    { label: "log", insert: "lg(", tone: "fn", name: "log₁₀" },
    { label: "sin⁻¹", insert: "asin(", tone: "fn" },
    { label: "cos⁻¹", insert: "acos(", tone: "fn" },
    { label: "tan⁻¹", insert: "atan(", tone: "fn" },
    { label: "eˣ", insert: "e^(", tone: "fn" },
    { label: "n!", insert: "!", tone: "fn" },
    { label: "x²", insert: "^2", tone: "fn" },
    { label: "xʸ", insert: "^", tone: "fn" },
    { label: "√", insert: "sqrt(", tone: "fn" },
    { label: "π", insert: "pi", tone: "fn" },
    { label: "nCr", insert: "nCr(", tone: "fn" },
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
    // Shows and types the decimal sign of the language
    { label: ".", action: "decimal" },
    { label: ";", insert: ";", tone: "op" },
    { label: "Ans", action: "ans", tone: "op" },
    { label: "=", action: "equals", tone: "go" },
];

const TONE: Record<NonNullable<Key["tone"]> | "digit", string> = {
    digit: "bg-gm-deep text-gm-ink border-gm-line hover:border-gm-grape-hi",
    op: "bg-gm-night text-gm-cyan border-gm-line hover:border-gm-cyan",
    fn: "bg-gm-night text-gm-ink-soft border-gm-line hover:border-gm-grape-hi text-[0.8rem]",
    go: "bg-gm-lime text-gm-void border-gm-lime-edge hover:brightness-110",
    danger: "bg-gm-night text-gm-coral border-gm-coral-edge",
};

/**
 * A scientific calculator: type or tap, Enter or = evaluates, Ans is the last result. Degrees by
 * default, as in school; the mode is remembered on this device. Keys and calculations run from left to
 * right in every language.
 */
export function CalculatorPad({ compact = false }: { compact?: boolean }) {
    const { t, language } = useI18n();
    const [input, setInput] = useState("");
    const [angle, setAngle] = useState<AngleMode>("deg");
    const [history, setHistory] = useState<{ input: string; result: CalcResult }[]>([]);
    const [ans, setAns] = useState(0);
    const inputRef = useRef<HTMLInputElement>(null);

    useEffect(() => {
        try {
            const stored = window.localStorage.getItem(ANGLE_KEY);
            if (stored === "rad" || stored === "deg") setAngle(stored);
        } catch {
            // Storage blocked: keep degrees.
        }
    }, []);

    const switchAngle = () => {
        const next = angle === "deg" ? "rad" : "deg";
        setAngle(next);
        try {
            window.localStorage.setItem(ANGLE_KEY, next);
        } catch {
            // Storage blocked: the mode lasts this visit.
        }
    };

    const live = useMemo(() => (input.trim() ? calculate(input, ans, angle) : null), [input, ans, angle]);
    const decimal = usesDecimalComma(language) ? "," : ".";
    const show = (result: CalcResult) => (result.ok ? localDecimal(result.text, language) : t("calc.error"));

    const equals = () => {
        if (!input.trim()) return;
        const result = calculate(input, ans, angle);
        setHistory(previous => [{ input, result }, ...previous].slice(0, 6));
        if (result.ok) {
            setAns(result.value);
            setInput("");
        }
    };

    const press = (key: Key) => {
        if (key.action === "equals") return equals();
        if (key.action === "clear") return setInput("");
        if (key.action === "delete") return setInput(previous => previous.slice(0, -1));
        const text = key.action === "ans" ? "Ans" : key.action === "decimal" ? decimal : (key.insert ?? "");
        const field = inputRef.current;
        const start = field?.selectionStart ?? input.length;
        const end = field?.selectionEnd ?? input.length;
        const next = input.slice(0, start) + text + input.slice(end);
        setInput(next);
        requestAnimationFrame(() => {
            if (!field || window.matchMedia("(pointer: coarse)").matches) return;
            field.focus();
            field.setSelectionRange(start + text.length, start + text.length);
        });
    };

    return (
        <div dir="ltr" className="flex flex-col gap-2">
            <div className="bg-gm-void border-gm-line flex flex-col gap-1 rounded-[0.75rem] border-2 p-3">
                <ol className="text-gm-ink-dim flex max-h-24 flex-col-reverse overflow-y-auto text-end [font-family:var(--font-code)] text-xs">
                    {history.map((entry, index) => (
                        <li key={index}>
                            {/* The Persian word for "error" would turn the line around */}
                            <bdi dir="ltr">
                                {entry.input} = <span className="text-gm-ink-soft">{show(entry.result)}</span>
                            </bdi>
                        </li>
                    ))}
                </ol>
                <input
                    ref={inputRef}
                    value={input}
                    onChange={event => setInput(event.target.value)}
                    onKeyDown={event => {
                        if (event.key === "Enter") {
                            event.preventDefault();
                            equals();
                        }
                    }}
                    aria-label={t("calc.input")}
                    autoComplete="off"
                    spellCheck={false}
                    inputMode="decimal"
                    placeholder="0"
                    className="text-gm-ink placeholder:text-gm-ink-dim w-full bg-transparent text-end [font-family:var(--font-code)] text-xl outline-none"
                />
                <p
                    className="text-gm-cyan min-h-6 text-end [font-family:var(--font-code)] text-base tabular-nums"
                    aria-live="polite">
                    <bdi dir="ltr">{live ? `= ${show(live)}` : ""}</bdi>
                </p>
            </div>
            <div className="flex items-center justify-between gap-2">
                <button
                    type="button"
                    onClick={switchAngle}
                    aria-pressed={angle === "rad"}
                    title={t("calc.angleHint")}
                    className="border-gm-grape-edge bg-gm-night text-gm-grape-hi focus-visible:outline-gm-cyan rounded-full border-2 px-3 py-1 text-xs font-bold tracking-wide focus-visible:outline-2">
                    {angle === "deg" ? "DEG" : "RAD"}
                </button>
                <div className="flex gap-2">
                    <button
                        type="button"
                        onClick={() => press({ label: "del", action: "delete" })}
                        aria-label={t("calc.delete")}
                        className={`${TONE.op} focus-visible:outline-gm-cyan inline-flex h-9 w-11 items-center justify-center rounded-[0.6rem] border-2 focus-visible:outline-2`}>
                        <Delete className="h-4 w-4" aria-hidden="true" />
                    </button>
                    <button
                        type="button"
                        onClick={() => press({ label: "AC", action: "clear" })}
                        className={`${TONE.danger} focus-visible:outline-gm-cyan h-9 rounded-[0.6rem] border-2 px-3 text-sm font-bold focus-visible:outline-2`}>
                        AC
                    </button>
                </div>
            </div>
            <div className={`grid grid-cols-5 ${compact ? "gap-1" : "gap-1.5"}`}>
                {KEYS.map(key => (
                    <button
                        key={key.label}
                        type="button"
                        onClick={() => press(key)}
                        aria-label={key.action === "decimal" ? t("calc.decimal") : key.name}
                        className={`${TONE[key.tone ?? "digit"]} focus-visible:outline-gm-cyan ${
                            compact ? "h-9" : "h-11"
                        } rounded-[0.6rem] border-2 font-semibold transition-[filter,border-color] duration-100 focus-visible:outline-2 active:translate-y-px`}>
                        {key.action === "decimal" ? decimal : key.label}
                    </button>
                ))}
            </div>
        </div>
    );
}

/** The calculator as a floating panel next to a level or an exam; it never blocks the task. */
export function CalculatorDock() {
    const { t } = useI18n();
    const [open, setOpen] = useState(false);
    return (
        <>
            <button
                type="button"
                onClick={() => setOpen(value => !value)}
                aria-expanded={open}
                aria-controls="calculator-panel"
                className="btn-arcade btn-arcade-night btn-arcade-sm shrink-0 whitespace-nowrap">
                <CalculatorIcon className="h-4 w-4" aria-hidden="true" />
                {t("calc.toggle")}
            </button>
            {open && (
                <section
                    id="calculator-panel"
                    aria-label={t("calc.title")}
                    className="gm-panel fixed inset-x-2 bottom-2 z-40 flex max-h-[85dvh] flex-col gap-2 overflow-y-auto rounded-[1rem] p-3 shadow-2xl sm:inset-x-auto sm:end-4 sm:bottom-4 sm:w-[22rem]">
                    <header className="flex items-center justify-between">
                        <h2 className="font-display text-gm-ink flex items-center gap-2 text-sm">
                            <CalculatorIcon className="text-gm-cyan h-4 w-4" aria-hidden="true" />
                            {t("calc.title")}
                        </h2>
                        <button
                            type="button"
                            onClick={() => setOpen(false)}
                            aria-label={t("calc.close")}
                            className="text-gm-ink-dim hover:text-gm-ink focus-visible:outline-gm-cyan rounded p-1 focus-visible:outline-2">
                            <X className="h-4 w-4" aria-hidden="true" />
                        </button>
                    </header>
                    <CalculatorPad compact />
                </section>
            )}
        </>
    );
}
