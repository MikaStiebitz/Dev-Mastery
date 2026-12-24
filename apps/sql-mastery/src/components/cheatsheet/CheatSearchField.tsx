"use client";

import { Search, X } from "lucide-react";
import { useId, useRef } from "react";

import { useCheatText } from "./useCheatText";

interface CheatSearchFieldProps {
    value: string;
    onChange: (value: string) => void;
    size?: "large" | "small";
}

/** The search box of the cheat sheet, on the page (large) and in the playground (small). */
export function CheatSearchField({ value, onChange, size = "large" }: CheatSearchFieldProps) {
    const { text } = useCheatText();
    const id = useId();
    const inputRef = useRef<HTMLInputElement>(null);
    const large = size === "large";
    return (
        <form role="search" onSubmit={event => event.preventDefault()} className="min-w-0">
            <label htmlFor={id} className="sr-only">
                {text("cheat.search.label")}
            </label>
            <div
                className={`border-gm-line bg-gm-night focus-within:border-gm-cyan flex items-center border-2 ${
                    large ? "gap-3 rounded-[10px] px-4" : "gap-2 rounded-[8px] px-3"
                }`}>
                <Search className={`text-gm-ink-dim shrink-0 ${large ? "h-5 w-5" : "h-4 w-4"}`} aria-hidden="true" />
                <input
                    ref={inputRef}
                    id={id}
                    type="search"
                    // Empty, it follows the page, so the placeholder does too
                    dir={value ? "auto" : undefined}
                    value={value}
                    onChange={event => onChange(event.target.value)}
                    onKeyDown={event => {
                        if (event.key === "Escape" && value) {
                            event.preventDefault();
                            onChange("");
                        }
                    }}
                    placeholder={text("cheat.search.placeholder")}
                    autoComplete="off"
                    autoCapitalize="off"
                    spellCheck={false}
                    className={`text-gm-ink placeholder:text-gm-ink-dim min-w-0 flex-1 bg-transparent outline-none [&::-webkit-search-cancel-button]:hidden ${
                        large ? "min-h-14 text-base" : "min-h-10 text-sm"
                    }`}
                />
                {value && (
                    <button
                        type="button"
                        onClick={() => {
                            onChange("");
                            inputRef.current?.focus();
                        }}
                        aria-label={text("cheat.search.clear")}
                        className="text-gm-ink-dim hover:text-gm-ink focus-visible:outline-gm-cyan flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-full focus-visible:outline-3">
                        <X className="h-4 w-4" aria-hidden="true" />
                    </button>
                )}
            </div>
        </form>
    );
}
