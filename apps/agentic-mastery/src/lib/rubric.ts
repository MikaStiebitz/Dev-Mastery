import { latinDigits } from "@mastery/i18n/numbers";

import { RUBRIC_PATTERNS } from "~/content/rubricPatterns";
import type { RewriteExercise, Rule, RubricCheck } from "~/content/types";
import type { Language } from "~/lib/languages";

/**
 * The prompt-rewrite grader. No model call: a checklist of rules over the learner's text, so the
 * same text always gets the same answer, offline, and a test can run the model answer through it.
 */

/** Accents, short vowels, joints and the letters that are typed in more than one way: one form for each. */
function foldLetters(text: string): string {
    return (
        latinDigits(text)
            .replace(/ß/g, "ss")
            .normalize("NFD")
            // Accents; Arabic vowel signs, hamza above and tatweel; zero-width joints; the nukta of ज़
            .replace(/[\u0300-\u036f\u064b-\u065f\u0670\u0640\u200b-\u200f\u093c]/g, "")
            .replace(/ı/g, "i")
            .replace(/[يى]/g, "ی")
            .replace(/ك/g, "ک")
            .replace(/[ةە]/g, "ه")
            // हिन्दी and हिंदी, पाँच and पांच, बॉस and बास
            .replace(/ँ/g, "ं")
            .replace(/[ङञणनम]\u094d(?=[क-भ])/g, "ं")
            .replace(/ऑ/g, "आ")
            .replace(/ॉ/g, "ा")
            .replace(/[।॥]/g, ".")
    );
}

/**
 * The text a rule reads: lowercase, accents folded (ä→a, é→e, ş→s, ı→i; ß becomes "ss"), digits 0-9
 * and one form for Persian and Devanagari letters. Terms in a rule go through the same fold.
 */
export function normalize(text: string): string {
    return foldLetters(text.toLowerCase());
}

const WORD_CHAR = "\\p{L}\\p{M}\\p{N}_";
const WORD_BOUNDARY = `(?:(?<=[${WORD_CHAR}])(?![${WORD_CHAR}])|(?<![${WORD_CHAR}])(?=[${WORD_CHAR}]))`;

/**
 * `\b` and `\w` know a to z only, which is all the folded text of a Latin alphabet has. A pattern
 * with letters of another script gets both for every script.
 */
function compile(pattern: string, flags = "i"): RegExp {
    const source = foldLetters(pattern);
    if (!/(?![a-z])\p{L}/iu.test(source)) return new RegExp(source, flags);
    let inClass = false;
    const unicode = source.replace(/\\?[^]/gu, token => {
        if (token === "[") inClass = true;
        if (token === "]") inClass = false;
        if (token === "\\b" && !inClass) return WORD_BOUNDARY;
        if (token === "\\w") return inClass ? WORD_CHAR : `[${WORD_CHAR}]`;
        return token;
    });
    return new RegExp(unicode, `${flags}u`);
}

const compiled = new Map<string, RegExp>();

function matches(pattern: string, text: string, flags?: string): boolean {
    const key = `${flags ?? ""}/${pattern}`;
    let expression = compiled.get(key);
    if (!expression) compiled.set(key, (expression = compile(pattern, flags)));
    return expression.test(text);
}

function words(text: string): number {
    return text.split(/\s+/).filter(word => /[\p{L}\p{N}]/u.test(word)).length;
}

function lines(text: string): number {
    return text.split(/\r?\n/).filter(line => line.trim().length > 0).length;
}

export function ruleMet(rule: Rule, raw: string, text = normalize(raw), written = writtenIn(text)): boolean {
    switch (rule.kind) {
        case "any":
            return rule.terms.some(term => text.includes(normalize(term)));
        case "count":
            return rule.terms.filter(term => text.includes(normalize(term))).length >= rule.min;
        case "regex":
            return matches(rule.pattern, text, rule.flags);
        case "matches":
            return rule.patterns.filter(pattern => matches(pattern, text)).length >= rule.min;
        case "minWords":
            return words(raw) >= rule.count;
        case "minLines":
            return lines(raw) >= rule.count;
        case "and":
            return rule.rules.every(inner => ruleMet(inner, raw, text, written));
        case "or":
            return rule.rules.some(inner => ruleMet(inner, raw, text, written));
        case "not":
            return !ruleMet(rule.rule, raw, text, written);
        case "english":
            return written.english && ruleMet(rule.rule, raw, text, written);
        case "others":
            return written.others.some(language => ruleMet(rule.rule(RUBRIC_PATTERNS[language]), raw, text, written));
    }
}

export interface CheckResult {
    check: RubricCheck;
    met: boolean;
}

export interface Grade {
    results: readonly CheckResult[];
    met: number;
    needed: number;
    passed: boolean;
    /** Enough checks found their words, but the text is a list of keywords and not a prompt. Never passes. */
    keywordList: boolean;
}

/**
 * Turkish puts into endings what other languages say with small words: `raporunu` (his report),
 * `istiyorum` (I want), `olduğunu` (that it is). A pile of keywords has the bare words.
 */
const TURKISH_ENDING =
    /^[a-z]{2,}(?:[iu]yor|[iu]yorum|[ea]c[ea]k|[ea]c[ea]gi[a-z]*|[dt][iu]g[iu][a-z]*|m[ea]s[iu][a-z]*|[ea]r[ea]k|[iu]nc[ea]|l[ea]r[iu][a-z]*|[iu]n[iu]|[dt][ea]ki|y[iu])$/;

/** Tells the words of a list (and those with one of the endings) from all others. */
function oneOf(words: string, ending?: RegExp): (word: string) => boolean {
    const known = new Set(normalize(words).split(" "));
    return word => known.has(word) || ending?.test(word) === true;
}

/**
 * The small words every sentence needs, language by language (English and German share a set). None of
 * them is a word a rubric looks for, so a prompt written in sentences has several of its language and a
 * pile of keywords has almost none.
 */
const FUNCTION_WORDS = {
    en: oneOf(
        "the a an to of and is are in for it you your me my i that this with on be as at or if so she he we her his " +
            "has have do does can will was were by from which what who them they our their its but there us please would could " +
            "der die das den dem des ein eine einen einem einer und ist sind im fur zu zum zur du dir dich mir mich mein meine " +
            "meinen meiner ich sie er es wir uns mit auf von als auch ob wenn dass oder aber hat haben kann wird bei aus was wie " +
            "bitte dein deine deinen unser unsere",
    ),
    es: oneOf(
        "el la los las un una unos unas de del al a y o e en con por para que se su sus mi mis tu tus lo le les me te nos es son " +
            "esta este esto estas estos esa ese eso estan esten ha han he hay haya tiene tengo tienen si pero donde quien hasta desde " +
            "cada muy ya tambien ser sea fue eran era puede pueda pueden porfa favor cual cuales nuestro nuestra algo",
    ),
    "pt-BR": oneOf(
        "o a os as um uma uns umas de do da dos das no na nos nas ao aos e ou em com por para pra que se seu sua seus suas meu minha " +
            "meus minhas eu ele ela eles elas voce me te lhe isso isto esse essa este esta estes estas estao estiver ha tem tenho mas " +
            "onde quem ate desde cada muito ja tambem ser seja foi eram era pode possa podem favor qual quais nosso nossa algo",
    ),
    tr: oneOf(
        "bir ve bu ile icin ama fakat da de mi mu ne o su ki gibi kadar olarak olan olsun var varsa her bana beni benim ben sen sana " +
            "seni senin biz bize bizim onu ona onun onlar lutfen ya veya hem daha ise cok hangi nasil bunu buna bunun sonra kendi",
        TURKISH_ENDING,
    ),
    fa: oneOf(
        "و در به از که را این آن با برای است هست هستند بود شد شود شده می نمی یک تا هم یا ما من تو شما او آنها خود اگر ولی اما بعد روی " +
            "هر چه کن کنید کند کنم باشد باشند دارد دارم دارند لطفا ها های بده بدهید",
    ),
    hi: oneOf(
        "का की के को में से पर है हैं हूँ और या यह वह ये वे इस उस इसे उसे इन उन इन्हें उन्हें उनके उनकी एक जो कि तो भी हो हों हम मैं मेरा मेरी मेरे " +
            "मुझे तुम तुम्हें आप आपका आपकी हमारा हमारी हमारे हमें अपना अपनी अपने ने था थी थे गया गई गए कर करो करें कीजिए रहा रही रहे जब तब तक लिए साथ कृपया",
    ),
} satisfies Record<Exclude<Language, "de">, (word: string) => boolean>;

/** The different words of a folded text. */
const wordsOf = (text: string): string[] => [...new Set(text.split(/[^\p{L}\p{M}]+/u))];

type OtherLanguage = keyof typeof RUBRIC_PATTERNS;
const OTHER_LANGUAGES = Object.keys(RUBRIC_PATTERNS) as OtherLanguage[];

/**
 * So many small words that English and German do not have are no accident, however much English code is
 * pasted below the prompt. An English or German text has two or three ("e.g.", ".com", "um"), and none
 * in another alphabet.
 */
const SURE: Readonly<Record<OtherLanguage, number>> = { es: 5, "pt-BR": 5, tr: 5, fa: 1, hi: 1 };

/** Whose patterns count for a folded text: a language needs as many small words in it as English and German have. */
function writtenIn(text: string): { english: boolean; others: readonly OtherLanguage[] } {
    const found = wordsOf(text);
    const foreign = found.filter(word => !FUNCTION_WORDS.en(word));
    const english = found.length - foreign.length;
    const all = (language: OtherLanguage) => found.filter(FUNCTION_WORDS[language]).length;
    const sure = (language: OtherLanguage) => foreign.filter(FUNCTION_WORDS[language]).length >= SURE[language];
    return {
        english: OTHER_LANGUAGES.every(language => all(language) <= english && !sure(language)),
        others: OTHER_LANGUAGES.filter(language => all(language) >= english || sure(language)),
    };
}

/** A line like "Expected: monthly totals" or "Format: 5 bullets": a label and its value. */
const LABELED_LINE = /^\s*(?:[-*]\s*)?\p{L}[\p{L}\p{M}\p{N}\u200c /&+-]{0,30}:\s*\S/u;

/**
 * True for text that strings rubric words together without sentences around them. A brief laid out as
 * labeled lines (Goal: … / Context: … / Format: …) is a structure the course teaches, not a pile.
 */
export function looksLikeKeywordList(raw: string): boolean {
    const labeled = raw.split(/\r?\n/).filter(line => LABELED_LINE.test(line)).length;
    if (labeled >= 3 && words(raw) >= 20) return false;
    const found = wordsOf(normalize(raw));
    return Object.values(FUNCTION_WORDS).every(isSmall => found.filter(isSmall).length < 3);
}

export function needed(exercise: Pick<RewriteExercise, "checks" | "passAt">): number {
    return Math.min(exercise.passAt ?? exercise.checks.length, exercise.checks.length);
}

/** Only this much of a text is graded: a prompt is never that long, and it keeps a pasted book from freezing the page. */
export const GRADED_LENGTH = 20_000;

export function gradeRewrite(exercise: Pick<RewriteExercise, "checks" | "passAt">, raw: string): Grade {
    const text = raw.slice(0, GRADED_LENGTH);
    const folded = normalize(text);
    const written = writtenIn(folded);
    const results = exercise.checks.map(check => ({ check, met: ruleMet(check.rule, text, folded, written) }));
    const met = results.filter(result => result.met).length;
    const required = needed(exercise);
    const keywordList = met >= required && looksLikeKeywordList(text);
    return { results, met, needed: required, passed: met >= required && !keywordList, keywordList };
}
