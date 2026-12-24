"use client";

import { useState } from "react";

import { useI18n } from "~/contexts/LanguageContext";
import { typedText } from "~/lib/net/typed";

const WEIGHTS = [128, 64, 32, 16, 8, 4, 2, 1];

/** One octet as eight switches with their place values, and the same number in decimal. */
export function BinaryBits({ value, onChange }: { value: number; onChange: (value: number) => void }) {
    const { t } = useI18n();
    const [typed, setTyped] = useState(String(value));
    const set = (next: number) => {
        onChange(next);
        setTyped(String(next));
    };
    return (
        <div className="grid gap-3">
            <div dir="ltr" className="grid grid-cols-8 gap-1.5 sm:gap-2" role="group" aria-label={t("binary.bits")}>
                {WEIGHTS.map(weight => {
                    const on = (value & weight) !== 0;
                    return (
                        <button
                            key={weight}
                            type="button"
                            aria-pressed={on}
                            aria-label={t("binary.bit", { weight: String(weight) })}
                            onClick={() => set(value ^ weight)}
                            className={`flex min-h-16 cursor-pointer flex-col items-center justify-center rounded-[0.8rem] border-2 font-[family-name:var(--font-code)] transition-colors ${
                                on ? "border-gm-cyan bg-gm-deep text-gm-cyan" : "border-gm-line bg-gm-void text-gm-ink-dim hover:border-gm-grape-hi"
                            }`}>
                            <span className="text-2xl font-bold">{on ? 1 : 0}</span>
                            <span className="text-[0.7rem] font-semibold">{weight}</span>
                        </button>
                    );
                })}
            </div>
            <label className="flex flex-wrap items-center gap-3">
                <span className="text-gm-ink-soft text-sm font-semibold">{t("binary.decimal")}</span>
                <input
                    value={typed}
                    inputMode="numeric"
                    onChange={event => {
                        setTyped(event.target.value);
                        const digits = typedText(event.target.value).trim();
                        if (/^\d{1,3}$/.test(digits) && Number(digits) <= 255) onChange(Number(digits));
                    }}
                    className="gm-field w-24 font-[family-name:var(--font-code)] text-lg"
                />
                <span className="text-gm-ink-dim font-[family-name:var(--font-code)] text-sm">
                    = {WEIGHTS.filter(weight => value & weight).join(" + ") || "0"}
                </span>
            </label>
        </div>
    );
}
