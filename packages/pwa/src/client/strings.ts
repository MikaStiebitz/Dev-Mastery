import { fillTemplate } from "@mastery/i18n/fillTemplate";
import { catalogString } from "@mastery/i18n/text";

/**
 * The notices of the offline support. English and German are written here, the other languages come
 * from the shared catalogs (packages/i18n/src/locales, docs/translations.md).
 */
export const pwaStringsEn = {
    "ready.title": "Ready for offline",
    "ready.body": "{app} is now saved on this device. You can keep learning without Wi-Fi.",
    "update.title": "Update available",
    "update.body": "A new version is ready. Reload to use it; your progress stays where it is.",
    "update.reload": "Reload",
    "toast.close": "Close notification",
    "toast.hotkey": "Press F8 to jump to this notice.",
} as const;

export type PwaStringKey = keyof typeof pwaStringsEn;

export const pwaStringsDe: Record<PwaStringKey, string> = {
    "ready.title": "Bereit für offline",
    "ready.body": "{app} ist jetzt auf diesem Gerät gespeichert. Du kannst ohne WLAN weiterlernen.",
    "update.title": "Update verfügbar",
    "update.body": "Eine neue Version ist bereit. Lade neu, um sie zu nutzen; dein Fortschritt bleibt erhalten.",
    "update.reload": "Neu laden",
    "toast.close": "Hinweis schließen",
    "toast.hotkey": "Drücke F8, um zu diesem Hinweis zu springen.",
};

const TABLES: Readonly<Record<string, Readonly<Record<PwaStringKey, string>>>> = {
    en: pwaStringsEn,
    de: pwaStringsDe,
};

export function pwaText(
    language: string,
    key: PwaStringKey,
    values?: Readonly<Record<string, string | number>>,
): string {
    const text = TABLES[language]?.[key] ?? catalogString(language, `pwa:${key}`) ?? pwaStringsEn[key];
    return values ? fillTemplate(text, values, language) : text;
}
