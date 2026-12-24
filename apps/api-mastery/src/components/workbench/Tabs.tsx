"use client";

import { textDirection } from "@mastery/i18n/languages";
import { useId, useRef, type KeyboardEvent, type ReactNode } from "react";

import { useI18n } from "~/contexts/LanguageContext";

export interface TabItem<T extends string> {
    id: T;
    label: ReactNode;
}

/** A row of tabs with arrow-key movement. The panel is rendered by the caller (`panelId` links them). */
export function TabBar<T extends string>({
    tabs,
    value,
    onChange,
    label,
    className = "",
}: {
    tabs: readonly TabItem<T>[];
    value: T;
    onChange: (next: T) => void;
    label: string;
    className?: string;
}) {
    const { language } = useI18n();
    const base = useId();
    const refs = useRef<Record<string, HTMLButtonElement | null>>({});
    // In a right-to-left page the next tab is on the left.
    const [forward, back] =
        textDirection(language) === "rtl" ? ["ArrowLeft", "ArrowRight"] : ["ArrowRight", "ArrowLeft"];

    const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
        const index = tabs.findIndex(tab => tab.id === value);
        let next = index;
        if (event.key === forward) next = (index + 1) % tabs.length;
        else if (event.key === back) next = (index - 1 + tabs.length) % tabs.length;
        else if (event.key === "Home") next = 0;
        else if (event.key === "End") next = tabs.length - 1;
        else return;
        event.preventDefault();
        const target = tabs[next]!;
        onChange(target.id);
        refs.current[target.id]?.focus();
    };

    return (
        <div role="tablist" aria-label={label} onKeyDown={onKeyDown} className={`flex flex-wrap gap-1 ${className}`}>
            {tabs.map(tab => {
                const selected = tab.id === value;
                return (
                    <button
                        key={tab.id}
                        ref={node => {
                            refs.current[tab.id] = node;
                        }}
                        type="button"
                        role="tab"
                        id={`${base}-${tab.id}`}
                        aria-selected={selected}
                        tabIndex={selected ? 0 : -1}
                        onClick={() => onChange(tab.id)}
                        className={`focus-visible:outline-gm-cyan min-h-10 cursor-pointer rounded-full px-3 text-xs font-bold transition-colors duration-150 focus-visible:outline-3 focus-visible:outline-offset-2 ${
                            selected ? "bg-gm-grape text-gm-ink" : "text-gm-ink-dim hover:bg-gm-deep hover:text-gm-ink"
                        }`}>
                        {tab.label}
                    </button>
                );
            })}
        </div>
    );
}
