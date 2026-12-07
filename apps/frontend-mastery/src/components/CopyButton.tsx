"use client";

import { Check, Copy } from "lucide-react";
import { useState } from "react";

import { useI18n } from "~/contexts/LanguageContext";

/** Copies a text to the clipboard and says so for a moment. */
export function CopyButton({ text, label }: { text: string; label?: string }) {
    const { t } = useI18n();
    const [done, setDone] = useState(false);
    const copy = async () => {
        try {
            await navigator.clipboard.writeText(text);
            setDone(true);
            window.setTimeout(() => setDone(false), 1800);
        } catch {
            // Clipboard blocked: the code is selectable on screen anyway.
        }
    };
    return (
        <button
            type="button"
            onClick={() => void copy()}
            className="btn-arcade btn-arcade-sm btn-arcade-night"
            aria-live="polite">
            {done ? (
                <Check className="text-gm-lime h-4 w-4" aria-hidden="true" />
            ) : (
                <Copy className="h-4 w-4" aria-hidden="true" />
            )}
            {done ? t("copy.done") : (label ?? t("copy.action"))}
        </button>
    );
}
