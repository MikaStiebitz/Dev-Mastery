"use client";

import { useMemo, useSyncExternalStore } from "react";

import { fillTemplate } from "@mastery/i18n/fillTemplate";

import { aiStringsDe } from "./aiStrings/de";
import { aiStringsEn, type AiStringKey, type AiStrings } from "./aiStrings/en";

export { aiStringsDe, aiStringsEn, type AiStringKey };

/**
 * The AI tutor's own strings. Every app has English and German; Git Mastery's other languages are loaded when
 * somebody uses them, and show English until then. Any other language stays English.
 */

const strings = new Map<string, AiStrings>([
    ["en", aiStringsEn],
    ["de", aiStringsDe],
]);

const LOADERS: Readonly<Record<string, () => Promise<AiStrings>>> = {
    es: () => import("./aiStrings/es").then(module => module.aiStringsEs),
    fa: () => import("./aiStrings/fa").then(module => module.aiStringsFa),
    hi: () => import("./aiStrings/hi").then(module => module.aiStringsHi),
    pt: () => import("./aiStrings/pt").then(module => module.aiStringsPt),
    tr: () => import("./aiStrings/tr").then(module => module.aiStringsTr),
};

const listeners = new Set<() => void>();
const loading = new Set<string>();
const base = (language: string): string => language.split("-")[0] ?? "";

/** Load a language's strings, if there are any to load. Exported for tests. */
export async function loadAiStrings(language: string): Promise<void> {
    const code = base(language);
    const load = Object.hasOwn(LOADERS, code) ? LOADERS[code] : undefined;
    if (!load || strings.has(code) || loading.has(code)) return;
    loading.add(code);
    try {
        strings.set(code, await load());
        for (const listener of listeners) listener();
    } catch {
        // No connection: English, and another try with the next panel.
    } finally {
        loading.delete(code);
    }
}

export type AiTranslate = (key: AiStringKey, values?: Readonly<Record<string, string | number>>) => string;

export function createAiTranslator(language: string): AiTranslate {
    const own = strings.get(base(language)) ?? aiStringsEn;
    return (key, values) => {
        const template = own[key] ?? aiStringsEn[key];
        return values ? fillTemplate(template, values, language) : template;
    };
}

/** The translator for a component, which shows the language as soon as it is there. */
export function useAiTranslator(language: string): AiTranslate {
    const loaded = useSyncExternalStore(
        listener => {
            listeners.add(listener);
            void loadAiStrings(language);
            return () => listeners.delete(listener);
        },
        () => strings.get(base(language)) ?? null,
        () => strings.get(base(language)) ?? null,
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps -- `loaded` is what the translator reads.
    return useMemo(() => createAiTranslator(language), [language, loaded]);
}

/** What the tutor is about, per app, in the learner's words. Only Git Mastery has more than two languages. */
export const AI_SUBJECT_LABELS: Readonly<Record<string, Readonly<Record<string, string>>>> = {
    hub: { en: "coding and the Dev Mastery apps", de: "Programmieren und die Dev-Mastery-Apps" },
    git: { en: "Git" },
    sql: { en: "SQL" },
    terminal: { en: "the terminal", de: "das Terminal" },
    api: { en: "APIs and HTTP", de: "APIs und HTTP" },
    frontend: { en: "HTML, CSS and Tailwind", de: "HTML, CSS und Tailwind" },
    python: { en: "Python" },
    rust: { en: "Rust" },
    agentic: { en: "prompting and AI agents", de: "Prompting und KI-Agenten" },
    math: { en: "maths", de: "Mathe" },
    robotics: { en: "robotics", de: "Robotik" },
    network: { en: "networking", de: "Netzwerke" },
};
