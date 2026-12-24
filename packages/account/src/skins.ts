import type { Localized } from "@mastery/i18n/text";

/**
 * The Pro skins: five whole-app palettes that come with Dev Mastery Pro, the same in every app.
 *
 * The colours live in packages/ui/src/styles/pro-skins.css (every app imports it); this list names
 * them and gives each a few swatches for the picker. The choice is remembered per browser under
 * one key, so on devmastery.org the hub and every app under it wear the same skin.
 */

export interface ProSkin {
    id: string;
    name: Localized;
    /** Background, the app's signature and the success colour, for the picker's swatch. */
    swatch: readonly [string, string, string];
}

export const PRO_SKINS: readonly ProSkin[] = [
    {
        id: "midnight",
        name: { en: "Midnight", de: "Mitternacht" },
        swatch: ["oklch(0.14 0.03 255)", "oklch(0.85 0.11 215)", "oklch(0.88 0.15 165)"],
    },
    {
        id: "synthwave",
        name: { en: "Synthwave", de: "Synthwave" },
        swatch: ["oklch(0.15 0.06 310)", "oklch(0.52 0.24 330)", "oklch(0.82 0.15 200)"],
    },
    {
        id: "phosphor",
        name: { en: "Phosphor", de: "Phosphor" },
        swatch: ["oklch(0.13 0.015 150)", "oklch(0.86 0.2 145)", "oklch(0.9 0.16 115)"],
    },
    {
        id: "fjord",
        name: { en: "Fjord", de: "Fjord" },
        swatch: ["oklch(0.2 0.02 240)", "oklch(0.84 0.07 205)", "oklch(0.52 0.08 250)"],
    },
    {
        id: "gilded",
        name: { en: "Gilded", de: "Vergoldet" },
        swatch: ["oklch(0.14 0.008 80)", "oklch(0.86 0.13 88)", "oklch(0.9 0.15 95)"],
    },
];

/** localStorage: the chosen skin id, or nothing for the app's own look. Shared by every app on an origin. */
export const PRO_SKIN_KEY = "dev-mastery-pro-skin";
/** The attribute on <html> the skins' CSS keys on. */
export const PRO_SKIN_ATTRIBUTE = "data-pro-skin";

export function isProSkinId(value: unknown): value is string {
    return typeof value === "string" && PRO_SKINS.some(skin => skin.id === value);
}

export function readProSkin(): string | null {
    if (typeof window === "undefined") return null;
    try {
        const value = window.localStorage.getItem(PRO_SKIN_KEY);
        return isProSkinId(value) ? value : null;
    } catch {
        return null;
    }
}

/** Remember a skin (null: back to the app's own look) and tell this tab's listeners. */
export function writeProSkin(id: string | null): void {
    try {
        if (id && isProSkinId(id)) window.localStorage.setItem(PRO_SKIN_KEY, id);
        else window.localStorage.removeItem(PRO_SKIN_KEY);
    } catch {
        // Storage refused: the skin still applies until the page reloads.
    }
    window.dispatchEvent(new CustomEvent(PRO_SKIN_EVENT, { detail: id }));
}

/** Fired in the tab that changed the skin; other tabs hear the storage event. */
export const PRO_SKIN_EVENT = "dev-mastery-pro-skin";

/** Put the skin on the page, or take it off. */
export function applyProSkin(id: string | null): void {
    if (typeof document === "undefined") return;
    const root = document.documentElement;
    if (id && isProSkinId(id)) root.setAttribute(PRO_SKIN_ATTRIBUTE, id);
    else root.removeAttribute(PRO_SKIN_ATTRIBUTE);
}
