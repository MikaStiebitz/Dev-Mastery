"use client";

import { useSyncExternalStore } from "react";

/** How the tutor speaks and listens, chosen once and kept in this browser for every app on the domain. */
export interface VoiceSettings {
    /** The natural voice (`naturalVoice.ts`), or one of the browser's own. */
    engine: "browser" | "natural" | "kokoro";
    /** Which of the natural voices, 0 to 9. */
    naturalVoice: number;
    kokoroVoice: number;
    parakeet: boolean;
    /** The browser voice picked per language (its `voiceURI`); without a pick the best one is used. */
    browserVoices: Readonly<Record<string, string>>;
    /** 1 is normal speed. */
    rate: number;
    /** The language the learner speaks, when it is not the app's. */
    listen: string | null;
    /** The learner was asked about the natural voice and does not want it. */
    offerDeclined: boolean;
}

export const RATES = [0.85, 1, 1.15, 1.3] as const;

const KEY = "dev-mastery-voice";
const DEFAULTS: VoiceSettings = {
    engine: "browser",
    naturalVoice: 0,
    kokoroVoice: 0,
    parakeet: false,
    browserVoices: {},
    rate: 1,
    listen: null,
    offerDeclined: false,
};

function parse(raw: string | null): VoiceSettings {
    try {
        const value = JSON.parse(raw ?? "{}") as Partial<Record<keyof VoiceSettings, unknown>>;
        const voices =
            typeof value.browserVoices === "object" && value.browserVoices !== null
                ? Object.entries(value.browserVoices).filter(
                      (entry): entry is [string, string] => typeof entry[1] === "string",
                  )
                : [];
        return {
            engine: value.engine === "natural" || value.engine === "kokoro" ? value.engine : "browser",
            kokoroVoice: value.kokoroVoice === 1 || value.kokoroVoice === 2 ? value.kokoroVoice : 0,
            parakeet: value.parakeet === true,
            naturalVoice:
                typeof value.naturalVoice === "number" && Number.isInteger(value.naturalVoice)
                    ? Math.min(Math.max(value.naturalVoice, 0), 9)
                    : 0,
            browserVoices: Object.fromEntries(voices),
            rate: RATES.find(rate => rate === value.rate) ?? 1,
            listen: typeof value.listen === "string" && value.listen ? value.listen : null,
            offerDeclined: value.offerDeclined === true,
        };
    } catch {
        return DEFAULTS;
    }
}

let current: VoiceSettings | null = null;
const listeners = new Set<() => void>();

export function voiceSettings(): VoiceSettings {
    if (current) return current;
    if (typeof window === "undefined") return DEFAULTS;
    try {
        current = parse(window.localStorage.getItem(KEY));
    } catch {
        current = DEFAULTS;
    }
    return current;
}

export function updateVoiceSettings(change: Partial<VoiceSettings>): void {
    current = { ...voiceSettings(), ...change };
    try {
        window.localStorage.setItem(KEY, JSON.stringify(current));
    } catch {
        // Storage refused: the choice lasts until the page is closed.
    }
    for (const listener of listeners) listener();
}

export function useVoiceSettings(): VoiceSettings {
    return useSyncExternalStore(
        listener => {
            listeners.add(listener);
            return () => listeners.delete(listener);
        },
        voiceSettings,
        () => DEFAULTS,
    );
}

/** Test hook: read the storage again. */
export function resetVoiceSettingsForTests(): void {
    current = null;
}
