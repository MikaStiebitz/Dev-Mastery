"use client";

import type { ComponentType, ReactNode, SVGProps } from "react";
import { ChevronDown, Languages } from "lucide-react";

import { cn } from "@mastery/ui/cn";

import type { AiTranslate } from "../../aiStrings";
import { baseLanguage, SPOKEN_LANGUAGES } from "../../voice/languages";
import { updateVoiceSettings, useVoiceSettings } from "../../voice/settings";

export type Icon = ComponentType<SVGProps<SVGSVGElement>>;

/** A one-tap question above the field. */
export function QuickAction({
    icon: Icon,
    label,
    onClick,
    disabled,
}: {
    icon: Icon;
    label: string;
    onClick(): void;
    disabled?: boolean;
}) {
    return (
        <button
            type="button"
            onClick={onClick}
            disabled={disabled}
            className="border-gm-line bg-gm-void text-gm-ink-soft hover:border-gm-grape-hi hover:text-gm-ink focus-visible:outline-gm-cyan inline-flex max-w-full items-center gap-1.5 rounded-full border-2 px-3 py-1.5 text-start text-xs font-semibold transition-colors focus-visible:outline-2 disabled:opacity-50">
            <Icon className="text-gm-gold h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            {label}
        </button>
    );
}

export function ProTag() {
    return (
        <span className="border-gm-gold-edge bg-gm-void text-gm-gold rounded-full border px-1.5 py-px text-[0.65rem] leading-tight font-bold uppercase">
            Pro
        </span>
    );
}

/** A native select in the panel's clothes: a real one, so phones show their own picker. */
export function PanelSelect({
    icon: Icon,
    label,
    value,
    onChange,
    children,
    className,
}: {
    icon?: Icon;
    /** Read by screen readers; the chosen option is what one sees. */
    label: string;
    value: string;
    onChange(value: string): void;
    children: ReactNode;
    className?: string;
}) {
    return (
        <span className={cn("relative inline-flex max-w-full min-w-0 items-center", className)}>
            {Icon && (
                <Icon
                    className="text-gm-ink-dim pointer-events-none absolute start-2.5 h-3.5 w-3.5"
                    aria-hidden="true"
                />
            )}
            <select
                aria-label={label}
                title={label}
                value={value}
                onChange={event => onChange(event.target.value)}
                className={cn(
                    "border-gm-line bg-gm-void text-gm-ink-soft hover:border-gm-grape-hi hover:text-gm-ink focus-visible:outline-gm-cyan h-8 w-full min-w-0 cursor-pointer appearance-none truncate rounded-full border-2 pe-7 text-xs font-semibold transition-colors focus-visible:outline-2",
                    Icon ? "ps-7.5" : "ps-3",
                )}>
                {children}
            </select>
            <ChevronDown className="text-gm-ink-dim pointer-events-none absolute end-2.5 h-3 w-3" aria-hidden="true" />
        </span>
    );
}

/** The language of a conversation: what the learner chose to speak, or the app's. */
export function useTalkLanguage(language: string): string {
    return useVoiceSettings().listen ?? language;
}

/** Which language the learner speaks into the microphone. Starts as the app's and is remembered. */
export function ListenLanguage({ language, t, className }: { language: string; t: AiTranslate; className?: string }) {
    const { listen } = useVoiceSettings();
    return (
        <PanelSelect
            icon={Languages}
            label={t("listenLanguage")}
            value={baseLanguage(listen ?? language)}
            onChange={value => updateVoiceSettings({ listen: value === baseLanguage(language) ? null : value })}
            className={className}>
            {SPOKEN_LANGUAGES.map(([code, name]) => (
                <option key={code} value={code}>
                    {name}
                </option>
            ))}
        </PanelSelect>
    );
}
