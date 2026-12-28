import { hold, isolateRuns } from "./bidi";
import { isRightToLeft, type KnownLanguage } from "./languages";
import { latinDigits } from "./numbers";

/**
 * Texts that live next to the content they belong to: `{ en, de }`, written in English and German by
 * the author. Every other language comes from a catalog (`src/locales/<language>.json` in the app),
 * which is looked up by the English text, so a level file stays readable with seven languages.
 *
 * - `L("Hello", "Hallo")` makes a text. A third argument names the meaning when one English word
 *   needs two translations ("Right" as a direction and as "correct").
 * - `L(m`Add ${a}`, m`Addiere ${a}`)` makes a text with values in it. The catalogs translate the
 *   sentence around the values once ("Suma ⟦0⟧"). A value may be a text itself; it is then shown
 *   in the same language.
 * - `same("git log")` is a text that reads the same in every language: code, addresses, names.
 * - `localize(text, language)` reads it. English is the fallback, so a hole shows up as English and
 *   never as nothing; the catalog test of each app fails on a hole long before that. In Persian it
 *   comes with the invisible marks that keep formulas and code upright (./bidi).
 *
 * How the catalogs are kept: docs/translations.md.
 */

export interface Localized extends Readonly<Partial<Record<Exclude<KnownLanguage, "en" | "de">, string>>> {
    readonly en: string;
    readonly de: string;
    /** What the text means, when the English words alone do not say it. Part of the catalog key. */
    readonly context?: string;
    /** The English sentence without its values, for a text that was built with `m`. */
    readonly message?: Message;
    /** Reads the same in every language, so no catalog lists it. */
    readonly same?: true;
}

export type MessageValue = string | number | Localized;

/** A sentence and the values in it, from the tag `m`. */
export interface Message {
    readonly strings: readonly string[];
    readonly values: readonly MessageValue[];
}

/** The app's translations for one language: interface strings by key, content texts by `textId`. */
export interface Catalog {
    readonly ui: Readonly<Record<string, string>>;
    readonly text: Readonly<Record<string, string>>;
}

/** Marks a template whose values must stay apart from its words: `` m`Round ${n} to ${place}` ``. */
export function m(strings: TemplateStringsArray, ...values: MessageValue[]): Message {
    return { strings: [...strings], values };
}

const isText = (value: MessageValue): value is Localized => typeof value === "object";

/** The sentence with `⟦0⟧`, `⟦1⟧` … where its values go: what a catalog translates. */
export function messagePattern(strings: readonly string[]): string {
    return strings.map((part, index) => (index === 0 ? part : `⟦${index - 1}⟧${part}`)).join("");
}

const showValue = (value: MessageValue, language: string, held = false): string => {
    if (!isText(value)) return String(value);
    return held && value.same ? hold(value.en) : wordsOf(value, language, held);
};

function fillMessage(message: Message, language: string): string {
    return message.strings
        .map((part, index) => (index === 0 ? part : showValue(message.values[index - 1] ?? "", language) + part))
        .join("");
}

function fillPattern(pattern: string, message: Message, language: string, held: boolean): string {
    return pattern.replace(/⟦(\d+)⟧/g, (_match, index: string) =>
        showValue(message.values[Number(index)] ?? "", language, held),
    );
}

/** A text in English and German, with its meaning where the English words are ambiguous. */
export function L(en: string | Message, de: string | Message, context?: string): Localized {
    const text: { -readonly [Key in keyof Localized]: Localized[Key] } & { en: string; de: string } = {
        en: typeof en === "string" ? en : fillMessage(en, "en"),
        de: typeof de === "string" ? de : fillMessage(de, "de"),
    };
    if (context !== undefined) text.context = context;
    if (typeof en !== "string") text.message = en;
    return text;
}

/** The same text in every language: code, commands, addresses, product names, pure formulas. */
export const same = (text: string): Localized => ({ en: text, de: text, same: true });

/**
 * The key of a text in the catalogs: a short hash of the English text (and its context). A changed
 * English text gets a new key, so an old translation can never stay behind under a new sentence.
 */
export function textId(en: string, context?: string): string {
    const source = context === undefined ? en : `${context}\u0004${en}`;
    let h1 = 0xdeadbeef;
    let h2 = 0x41c6ce57;
    for (let index = 0; index < source.length; index += 1) {
        const code = source.charCodeAt(index);
        h1 = Math.imul(h1 ^ code, 2654435761);
        h2 = Math.imul(h2 ^ code, 1597334677);
    }
    h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
    h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
    return (4294967296 * (2097151 & h2) + (h1 >>> 0)).toString(36).padStart(11, "0");
}

/**
 * The catalogs loaded so far. One app runs per page, so one table is enough; the language provider
 * fills it before it switches the language (`createI18n`, option `catalogs`).
 */
const catalogs = new Map<string, Catalog>();

export function registerCatalog(language: string, catalog: Catalog): void {
    catalogs.set(language, catalog);
}

export const loadedCatalog = (language: string): Catalog | undefined => catalogs.get(language);

/**
 * Translations of content that arrives after the app was built (the paid course packs), by language.
 * Kept apart from the app's catalog, which may be loaded before or after them.
 */
const added = new Map<string, Record<string, string>>();

export function addCatalogTexts(language: string, texts: Readonly<Record<string, string>>): void {
    added.set(language, { ...added.get(language), ...texts });
}

const translationOf = (language: string, id: string): string | undefined =>
    catalogs.get(language)?.text[id] ?? added.get(language)?.[id];

/**
 * An interface string of a shared package (`account:signOut`, `app:nav.menu`) in a language that comes
 * from a catalog; undefined where the caller falls back to its own English.
 */
export const catalogString = (language: string, key: string): string | undefined => catalogs.get(language)?.ui[key];

/**
 * What no catalog lists because it has no words, a line of formulas: "$a = 2$." A Hindi sentence ends
 * with a danda, also behind a formula.
 */
const wordless = (text: string, language: string): string =>
    language === "hi" ? text.replace(/(?<=\$)\.(?=\s|$)/g, "।") : text;

/**
 * The words in a language: the text's own, else the catalog's, else the English ones. `held` keeps the
 * values that are code together for `isolateRuns`.
 */
function wordsOf(text: Localized, language: string, held = false): string {
    if (language === "en") return text.en;
    if (language === "de") return text.de || text.en;
    const own = text[language as "es"];
    if (own) return own;
    if (text.same) return wordless(text.en, language);
    if (text.message) {
        const pattern = translationOf(language, textId(messagePattern(text.message.strings), text.context));
        // Without a translation the sentence is English, and so are the texts inside it
        return pattern ? fillPattern(pattern, text.message, language, held) : wordless(text.en, language);
    }
    return translationOf(language, textId(text.en, text.context)) || wordless(text.en, language);
}

/**
 * The text as it is shown in a language. What is copied, saved, sent or compared goes through
 * `withoutMarks` (./bidi).
 */
export const localize = (text: Localized, language: string): string =>
    isolateRuns(wordsOf(text, language, isRightToLeft(language)), language);

/** For search: the text in the language and in English, so a learner finds the English term too. */
export function searchText(text: string | Localized, language: string): string {
    if (typeof text === "string") return text;
    const shown = wordsOf(text, language);
    return shown === text.en ? shown : `${shown} ${text.en}`;
}

/**
 * What a search compares, for the words typed and the words searched alike: case, accents, the dotted
 * and dotless Turkish i, the Arabic forms of Persian letters, the dot under Hindi ones ("फ़ाइल", which
 * many type as "फाइल"), the invisible marks inside words and the digits of the language make no
 * difference. "funcion" finds "función".
 */
export function searchKey(text: string): string {
    return latinDigits(text)
        .toLowerCase()
        .normalize("NFD")
        .replace(/[\u0300-\u036f\u093c\u200c\u200d\u2066-\u2069]/g, "")
        .normalize("NFC")
        .replace(/ı/g, "i")
        .replace(/ي/g, "ی")
        .replace(/ك/g, "ک");
}

/** A value that is code or a formula as it is, or a text to read in the language: shown like `localize`. */
export function textIn(text: string | Localized, language: string): string {
    return typeof text === "string" ? isolateRuns(text, language) : localize(text, language);
}

/** Strings only in English and German turned into texts, leaf by leaf: for tables kept per language. */
export type Paired<T> = T extends string ? Localized : { readonly [Key in keyof T]: Paired<T[Key]> };

/**
 * One table of texts from an English and a German one with the same shape. A feature that keeps its
 * strings as two tables (SQL Mastery's error finder) becomes translatable this way without moving a line.
 */
export function pairTexts<T>(en: T, de: { readonly [Key in keyof T]: unknown }): Paired<T> {
    if (typeof en === "string") return L(en, String(de)) as Paired<T>;
    const german = de as Readonly<Record<string, unknown>>;
    const entries = Object.entries(en as Record<string, unknown>).map(([key, value]) => [
        key,
        pairTexts(value, german[key] as never),
    ]);
    return (Array.isArray(en) ? entries.map(([, value]) => value) : Object.fromEntries(entries)) as Paired<T>;
}
