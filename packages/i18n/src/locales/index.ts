import type { Catalog } from "../text";

/**
 * The strings of the shared packages (packages/app, account, pwa) in the languages that come from a
 * catalog: the account dialog, the app switcher, the placement test, the offline notices. `createI18n`
 * loads them together with the app's own. The files are made with `npm run i18n -- … shared`
 * (docs/translations.md).
 */
export const sharedCatalogs: Readonly<Partial<Record<string, () => Promise<{ default: Catalog }>>>> = {
    es: () => import("./es.json"),
    fa: () => import("./fa.json"),
    hi: () => import("./hi.json"),
    "pt-BR": () => import("./pt-BR.json"),
    tr: () => import("./tr.json"),
};
