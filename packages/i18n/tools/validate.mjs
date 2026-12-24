// @ts-check
/**
 * What a translation must keep, checked without knowing the language: the parts a learner types or
 * compares (code, formulas, placeholders, numbers) and the markup around them. The German text shows
 * how far a translation may move: where it differs from the English one, others may too.
 */

/** @param {string} text @param {RegExp} pattern */
const all = (text, pattern) => [...text.matchAll(pattern)].map(match => match[0]);

/** @param {readonly string[]} a @param {readonly string[]} b */
const sameItems = (a, b) => a.length === b.length && [...a].sort().join("\u0000") === [...b].sort().join("\u0000");

const CODE = /```[\s\S]*?```|`[^`]+`/g;
const MATH = /(?<!\\)\$[^$]+(?<!\\)\$/g;
const PLACEHOLDER = /\{[A-Za-z_]\w*\}/g;
const VALUE = /⟦\d+⟧/g;
/** An address without the full stop, danda or backtick after it. */
const URL = /https?:\/\/[^\s)»”"،。`]*[^\s)»”"،。`.,;:!?।]/g;

/** The formulas; the `$` of a shell variable in backticks does not open one. @param {string} text */
const formulas = text => all(text.replace(CODE, " "), MATH).map(bareMath);

/** Digits of the scripts a translation may use, as 0-9. @param {string} text */
const latin = text =>
    text.replace(/[\u06f0-\u06f9\u0660-\u0669\u0966-\u096f]/g, digit => {
        const code = digit.charCodeAt(0);
        const zero = code >= 0x0966 ? 0x0966 : code >= 0x06f0 ? 0x06f0 : 0x0660;
        return String(code - zero);
    });

/** A formula without the words in it, which a translation changes. @param {string} math */
const bareMath = math =>
    math
        .replace(/\\(?:text|operatorname|mathrm|textbf)\{[^}]*\}/g, "\\text{}")
        .replace(/\s+/g, "")
        .replace(/\{,\}/g, ".");

/** The numbers outside code, formulas and placeholders. @param {string} text */
const numbers = text =>
    all(
        latin(text)
            .replace(CODE, " ")
            .replace(MATH, " ")
            .replace(PLACEHOLDER, " ")
            .replace(VALUE, " ")
            .replace(URL, " "),
        /\d+(?:[.,\u066b\u00a0\u202f\s]\d+)*/g,
    )
        .flatMap(number => number.split(/[^\d]+/))
        .filter(Boolean);

/**
 * The translation without the invisible direction marks some editors and keyboards add. The apps set
 * them when they show a text (src/bidi.ts).
 *
 * @param {string} text
 */
export const withoutMarks = text => text.replace(/[\u2066-\u2069]/g, "");

const SCRIPT = { fa: /\p{Script=Arabic}/u, hi: /\p{Script=Devanagari}/u };
/** Letters that only slip in by accident. */
const FOREIGN = {
    es: /[\p{Script=Cyrillic}\p{Script=Han}\p{Script=Arabic}\p{Script=Devanagari}]/u,
    "pt-BR": /[\p{Script=Cyrillic}\p{Script=Han}\p{Script=Arabic}\p{Script=Devanagari}]/u,
    tr: /[\p{Script=Cyrillic}\p{Script=Han}\p{Script=Arabic}\p{Script=Devanagari}]/u,
    fa: /[\p{Script=Cyrillic}\p{Script=Han}\p{Script=Devanagari}]/u,
    hi: /[\p{Script=Cyrillic}\p{Script=Han}\p{Script=Arabic}]/u,
};

/**
 * The problems of one translation: `errors` break something, `warnings` are worth a second look.
 *
 * @param {{ en: string, de: string }} source
 * @param {string} translation
 * @param {string} language
 * @returns {{ errors: string[], warnings: string[] }}
 */
export function checkTranslation(source, translation, language) {
    /** @type {string[]} */
    const errors = [];
    /** @type {string[]} */
    const warnings = [];
    const { en, de } = source;
    if (!translation.trim()) return { errors: ["empty"], warnings };
    if (withoutMarks(translation) !== translation) errors.push("direction marks (U+2066 to U+2069) in the text");

    // Placeholders and values: every one the English text has, and no other
    for (const [name, pattern] of /** @type {const} */ ([
        ["placeholder", PLACEHOLDER],
        ["value", VALUE],
    ])) {
        const plain = (/** @type {string} */ text) =>
            name === "placeholder" ? text.replace(CODE, " ").replace(MATH, " ") : text;
        const wanted = new Set(all(plain(en), pattern));
        const german = new Set(all(plain(de), pattern));
        const got = new Set(all(plain(translation), pattern));
        for (const item of wanted)
            if (!got.has(item) && (german.has(item) || name === "value")) errors.push(`${name} ${item} is missing`);
        for (const item of got) if (!wanted.has(item)) errors.push(`${name} ${item} is not in the English text`);
    }

    const codeEn = all(en, CODE);
    const codeDe = all(de, CODE);
    const code = all(translation, CODE);
    if (!sameItems(code, codeEn)) {
        // German may have translated a comment or a sample value inside the code: then so may others
        const missing = codeEn.filter(item => codeDe.includes(item) && !code.includes(item));
        const extra = code.filter(item => !codeEn.includes(item));
        if (missing.length > 0) errors.push(`code ${missing.join(" ")} is missing or changed`);
        else if (extra.length > 0 && sameItems(codeEn, codeDe))
            errors.push(`code ${extra.join(" ")} is not in the English text`);
        else if (code.length !== codeEn.length && code.length !== codeDe.length)
            warnings.push(`${code.length} code spans, English has ${codeEn.length}`);
    }
    if ((translation.match(/`/g) ?? []).length % 2 !== (en.match(/`/g) ?? []).length % 2)
        errors.push("a backtick is not closed");

    const mathEn = formulas(en);
    if (mathEn.length > 0) {
        const mathDe = formulas(de);
        const math = formulas(translation);
        if (!sameItems(math, mathEn)) {
            const missing = mathEn.filter(item => mathDe.includes(item) && !math.includes(item));
            if (missing.length > 0) errors.push(`formula ${missing.join(" ")} is missing or changed`);
            else if (math.length !== mathEn.length && math.length !== mathDe.length)
                errors.push(`${math.length} formulas, English has ${mathEn.length}`);
        }
        if ((translation.replace(CODE, " ").match(/(?<!\\)\$/g) ?? []).length % 2 !== 0)
            errors.push("a $ is not closed");
    }

    const bold = (/** @type {string} */ text) => (text.replace(CODE, " ").match(/\*\*/g) ?? []).length;
    if (bold(translation) % 2 !== bold(en) % 2 || (bold(translation) !== bold(en) && bold(translation) !== bold(de)))
        errors.push(`** marks: ${bold(translation)}, English has ${bold(en)}`);

    const breaks = (/** @type {string} */ text) => (text.match(/\n/g) ?? []).length;
    if (breaks(translation) !== breaks(en) && breaks(translation) !== breaks(de))
        errors.push(`${breaks(translation)} line breaks, English has ${breaks(en)}`);
    if (/^\s/.test(translation) !== /^\s/.test(en) || /\s$/.test(translation) !== /\s$/.test(en))
        errors.push("space at the start or end differs from the English text");

    for (const url of all(en, URL))
        if (all(de, URL).includes(url) && !translation.includes(url)) errors.push(`link ${url} is missing`);

    const counted = numbers(translation);
    if (!sameItems(counted, numbers(en)) && !sameItems(counted, numbers(de))) {
        warnings.push(`numbers ${counted.join(" ") || "none"}, English has ${numbers(en).join(" ") || "none"}`);
    }

    // The words outside code and formulas are in the language's own script
    const prose = translation.replace(CODE, " ").replace(MATH, " ").replace(PLACEHOLDER, " ").replace(VALUE, " ");
    const words =
        en
            .replace(CODE, " ")
            .replace(MATH, " ")
            .replace(PLACEHOLDER, " ")
            .replace(VALUE, " ")
            .match(/\p{L}{2,}/gu) ?? [];
    const script = SCRIPT[/** @type {"fa"} */ (language)];
    if (script && words.length >= 3 && !script.test(prose))
        (translation === en ? warnings : errors).push("not written in the language's script");
    else if (words.length >= 4 && translation === en && en !== de) warnings.push("the same as the English text");
    if (FOREIGN[/** @type {"es"} */ (language)]?.test(prose)) errors.push("letters of another script");
    if (language === "fa" && /[\u0643\u064a\u0649]/.test(prose)) errors.push("Arabic ك or ي instead of Persian ک or ی");
    if (/\ufffd/.test(translation)) errors.push("a broken character");

    if (en.length > 60 && translation.length < en.length * 0.45) warnings.push("much shorter than the English text");
    if (en.length > 60 && translation.length > en.length * 2.1) warnings.push("much longer than the English text");
    return { errors, warnings };
}
