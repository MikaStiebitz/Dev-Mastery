#!/usr/bin/env node
// @ts-check
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import {
    CATALOG_LANGUAGES,
    catalogProblems,
    changedStrings,
    readCatalog,
    sourceCatalog,
    writeCatalog,
} from "./catalogs.mjs";
import { collectTexts, SHARED_ROOT } from "./collect.mjs";
import { formatWork, parseAnswers } from "./exchange.mjs";
import { checkTranslation, withoutMarks } from "./validate.mjs";

/**
 * Keeps the catalogs of the apps (`npm run i18n -- <command> <app> …`, see docs/translations.md).
 * The app "shared" stands for the strings of the packages every app uses (account dialog, menus):
 *
 *   status  <app> [--all]              what is missing, outdated or broken (--all lists the warnings too)
 *   todo    <app> <language> [file]    writes the texts without a translation as a work file
 *   check   <app> <language> <file>    checks an answer file without saving it
 *   apply   <app> <language> <file>    checks an answer file and saves it into the catalog
 *   sync    <app>                      records the English texts and drops translations nobody needs
 *   show    <app> <language> [words]   prints translations next to their English text
 */

const APPS = path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "..", "..", "apps");
const [command = "", app = "", ...rest] = process.argv.slice(2);

/** @param {string} message @returns {never} */
function fail(message) {
    console.error(message);
    process.exit(1);
}

/** @param {string} name */
function rootOf(name) {
    if (!name) return fail(`Name an app: ${fs.readdirSync(APPS).join(", ")} or shared.`);
    if (name === "shared") return SHARED_ROOT;
    // A folder with its own `src`, as a paid course pack has (docs/pro-content.md).
    if (name.includes("/")) return fs.existsSync(path.resolve(name, "src")) ? path.resolve(name) : fail(`No src in ${name}.`);
    const root = [name, `${name}-mastery`].map(folder => path.join(APPS, folder)).find(folder => fs.existsSync(folder));
    return root ?? fail(`No app "${name}" in apps/.`);
}

/** @param {string | undefined} language */
function languageOf(language) {
    if (!language || !CATALOG_LANGUAGES.includes(/** @type {"es"} */ (language)))
        fail(`Name a language: ${CATALOG_LANGUAGES.join(", ")}.`);
    return /** @type {string} */ (language);
}

/**
 * `sync` drops the translations of changed strings, so a translation made before it would be lost.
 *
 * @param {string} root @param {Awaited<ReturnType<typeof collectTexts>>} collected
 */
function stopBeforeSync(root, collected) {
    const changed = changedStrings(collected, readCatalog(root, "source"));
    if (changed.length > 0)
        fail(`English texts changed: run \`npm run i18n -- sync ${app}\` first.\n  ${changed.join("\n  ")}`);
}

/** @param {Awaited<ReturnType<typeof collectTexts>>} collected @returns {Map<string, { kind: "ui" | "text", en: string, de: string }>} */
const byName = collected =>
    new Map([
        ...collected.ui.map(
            entry =>
                /** @type {const} */ ([entry.key, { kind: /** @type {const} */ ("ui"), en: entry.en, de: entry.de }]),
        ),
        ...collected.text.map(
            entry =>
                /** @type {const} */ ([entry.id, { kind: /** @type {const} */ ("text"), en: entry.en, de: entry.de }]),
        ),
    ]);

/** @param {string} root @param {string} language @param {string} file @param {boolean} save */
async function takeAnswers(root, language, file, save) {
    const collected = await collectTexts(root);
    stopBeforeSync(root, collected);
    const known = byName(collected);
    const catalog = readCatalog(root, language);
    let bad = 0;
    const answers = parseAnswers(fs.readFileSync(file, "utf8"));
    for (const [name, answer] of answers) {
        const source = known.get(name);
        if (!source) {
            console.log(`? ${name}: the app has no such text`);
            bad += 1;
            continue;
        }
        // Reading an answer drops the spaces around it; the few texts that need them get them back
        const [, before = "", after = ""] = /^(\s*)[\s\S]*?(\s*)$/.exec(source.en) ?? [];
        const translation = `${before}${withoutMarks(answer).trim()}${after}`;
        const { errors, warnings } = checkTranslation(source, translation, language);
        for (const problem of errors) console.log(`✗ ${name}: ${problem}`);
        for (const problem of warnings) console.log(`! ${name}: ${problem}`);
        if (errors.length > 0) bad += 1;
        else catalog[source.kind][name] = translation;
    }
    console.log(`${answers.size} answers, ${bad} refused.`);
    if (save) writeCatalog(root, language, collected, catalog);
    if (bad > 0) process.exitCode = 1;
}

switch (command) {
    case "status": {
        const { unresolved, byLanguage, collected } = await catalogProblems(rootOf(app));
        console.log(`${app}: ${collected.ui.length} interface strings, ${collected.text.length} content texts`);
        for (const { file, line, why, code } of unresolved)
            console.log(`  unreadable ${file}:${line} ${why}\n    ${code.replace(/\s+/g, " ")}`);
        for (const [language, report] of Object.entries(byLanguage)) {
            console.log(
                `  ${language}: ${report.missing.length} missing, ${report.errors.length} errors, ${report.warnings.length} warnings`,
            );
            for (const line of [
                ...report.missing.slice(0, rest.includes("--all") ? Infinity : 5).map(entry => `missing ${entry}`),
                ...report.errors.map(entry => `error ${entry}`),
                ...(rest.includes("--all") ? report.warnings.map(entry => `warning ${entry}`) : []),
            ])
                console.log(`    ${line}`);
        }
        if (
            unresolved.length > 0 ||
            Object.values(byLanguage).some(report => report.missing.length + report.errors.length > 0)
        )
            process.exitCode = 1;
        break;
    }
    case "todo": {
        const root = rootOf(app);
        const language = languageOf(rest[0]);
        const collected = await collectTexts(root);
        stopBeforeSync(root, collected);
        const catalog = readCatalog(root, language);
        const source = readCatalog(root, "source");
        const work = [
            ...collected.ui
                .filter(entry => !catalog.ui[entry.key] || source.ui[entry.key] !== entry.en)
                .map(entry => ({ ...entry, name: entry.key })),
            ...collected.text
                .filter(entry => !catalog.text[entry.id])
                .map(entry => ({ ...entry, name: entry.id, role: `${entry.file}:${entry.line} ${entry.role}` })),
        ];
        const content = formatWork(work);
        if (rest[1]) fs.writeFileSync(rest[1], content);
        else process.stdout.write(content);
        console.error(`${work.length} texts to translate into ${language}.`);
        break;
    }
    case "check":
    case "apply":
        await takeAnswers(
            rootOf(app),
            languageOf(rest[0]),
            rest[1] ?? fail("Name the answer file."),
            command === "apply",
        );
        break;
    case "sync": {
        const root = rootOf(app);
        const collected = await collectTexts(root);
        const changed = changedStrings(collected, readCatalog(root, "source"));
        for (const language of CATALOG_LANGUAGES) {
            const catalog = readCatalog(root, language);
            // A translation of the old words is no translation of the new ones
            for (const key of changed) delete catalog.ui[key];
            writeCatalog(root, language, collected, catalog);
        }
        writeCatalog(root, "source", collected, sourceCatalog(collected));
        console.log(
            `${app}: ${collected.ui.length} interface strings, ${collected.text.length} content texts recorded.`,
        );
        break;
    }
    case "show": {
        const root = rootOf(app);
        const language = languageOf(rest[0]);
        const needle = rest.slice(1).join(" ").toLowerCase();
        const catalog = readCatalog(root, language);
        for (const [name, { kind, en }] of byName(await collectTexts(root))) {
            const translation = catalog[kind][name] ?? "";
            if (needle && !`${name} ${en} ${translation}`.toLowerCase().includes(needle)) continue;
            console.log(`@@ ${name}\n  en: ${en}\n  ${language}: ${translation}\n`);
        }
        break;
    }
    default:
        fail("Usage: npm run i18n -- <status|todo|check|apply|sync|show> <app> …  (docs/translations.md)");
}
