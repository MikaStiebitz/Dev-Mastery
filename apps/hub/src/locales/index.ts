/**
 * The languages that are downloaded when a visitor first needs them. English and German are written
 * next to the content; these files are made from them (`npm run i18n`, docs/translations.md).
 */
export const catalogs = {
    es: () => import("./es.json"),
    fa: () => import("./fa.json"),
    hi: () => import("./hi.json"),
    "pt-BR": () => import("./pt-BR.json"),
    tr: () => import("./tr.json"),
};
