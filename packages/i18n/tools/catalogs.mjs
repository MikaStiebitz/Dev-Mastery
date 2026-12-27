// @ts-check
import fs from "node:fs";
import path from "node:path";

import { collectTexts } from "./collect.mjs";
import { checkTranslation } from "./validate.mjs";

/** The languages that come from a catalog. English and German are written next to the content. */
export const CATALOG_LANGUAGES = /** @type {const} */ (["es", "fa", "hi", "pt-BR", "tr"]);

/** @typedef {{ ui: Record<string, string>, text: Record<string, string> }} Catalog */
/** @typedef {import("./collect.mjs").Collected} Collected */

/** @param {string} appRoot @param {string} name */
const localeFile = (appRoot, name) => path.join(appRoot, "src", "locales", `${name}.json`);

/** @param {string} appRoot @param {string} name @returns {Catalog} */
export function readCatalog(appRoot, name) {
    const file = localeFile(appRoot, name);
    if (!fs.existsSync(file)) return { ui: {}, text: {} };
    return JSON.parse(fs.readFileSync(file, "utf8"));
}

/**
 * Writes a catalog in the order of the source, without entries the app no longer has, so the files
 * of all languages line up and a change reads well in a diff.
 *
 * @param {string} appRoot @param {string} name @param {Collected} collected @param {Catalog} catalog
 */
export function writeCatalog(appRoot, name, collected, catalog) {
    /** @type {Catalog} */
    const ordered = { ui: {}, text: {} };
    for (const { key } of collected.ui) if (catalog.ui[key]) ordered.ui[key] = catalog.ui[key];
    for (const { id } of collected.text) if (catalog.text[id]) ordered.text[id] = catalog.text[id];
    const file = localeFile(appRoot, name);
    fs.mkdirSync(path.dirname(file), { recursive: true });
    // The mark tells the service worker's build which chunk is a language nobody may need (packages/pwa)
    fs.writeFileSync(file, `${JSON.stringify({ catalog: `mastery-catalog:${name}`, ...ordered }, null, 1)}\n`);
}

/** The English texts the translations were made from: what `source.json` holds. @param {Collected} collected @returns {Catalog} */
export const sourceCatalog = collected => ({
    ui: Object.fromEntries(collected.ui.map(entry => [entry.key, entry.en])),
    text: Object.fromEntries(collected.text.map(entry => [entry.id, entry.en])),
});

/**
 * The interface strings whose English words are not the recorded ones any more, by key: a content text
 * gets a new id with new words, an interface string keeps its key.
 *
 * @param {Collected} collected @param {Catalog} source what `source.json` holds
 */
export const changedStrings = (collected, source) =>
    collected.ui.filter(({ key, en }) => source.ui[key] !== undefined && source.ui[key] !== en).map(({ key }) => key);

/**
 * What is missing, outdated or broken in the app's catalogs.
 *
 * @param {string} appRoot
 * @param {readonly string[]} [languages]
 */
export async function catalogProblems(appRoot, languages = CATALOG_LANGUAGES) {
    const collected = await collectTexts(appRoot);
    const source = readCatalog(appRoot, "source");
    // Interface strings keep their key when the English words change; the recorded words show it
    const outdated = new Set(collected.ui.filter(entry => source.ui[entry.key] !== entry.en).map(entry => entry.key));

    /** @type {Record<string, { missing: string[], errors: string[], warnings: string[] }>} */
    const byLanguage = {};
    for (const language of languages) {
        const catalog = readCatalog(appRoot, language);
        /** @type {{ missing: string[], errors: string[], warnings: string[] }} */
        const report = { missing: [], errors: [], warnings: [] };
        const entries = [
            ...collected.ui.map(entry => ({
                ...entry,
                name: entry.key,
                where: "translations/en.ts",
                translation: outdated.has(entry.key) ? undefined : catalog.ui[entry.key],
            })),
            ...collected.text.map(entry => ({
                ...entry,
                name: entry.id,
                where: `${entry.file}:${entry.line}`,
                translation: catalog.text[entry.id],
            })),
        ];
        for (const { name, where, en, de, translation } of entries) {
            if (translation === undefined) {
                report.missing.push(`${where} ${name}: ${en.slice(0, 80)}`);
                continue;
            }
            const { errors, warnings } = checkTranslation({ en, de }, translation, language);
            for (const problem of errors) report.errors.push(`${where} ${name}: ${problem}`);
            for (const problem of warnings) report.warnings.push(`${where} ${name}: ${problem}`);
        }
        byLanguage[language] = report;
    }
    return { collected, unresolved: collected.unresolved, byLanguage };
}
