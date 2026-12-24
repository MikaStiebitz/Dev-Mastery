/**
 * Languages the tutor listens to and speaks, and finding out which one a text is in.
 *
 * The app's language is only the starting point: many learners use the English site and talk German, and the
 * tutor answers in the language it is asked in. Reading that answer with the app's voice gives German words
 * with an American accent, so what is read aloud decides the voice.
 */

/** Languages offered for dictation, by their own names, in the order of the menu. */
export const SPOKEN_LANGUAGES: readonly (readonly [code: string, name: string])[] = [
    ["de", "Deutsch"],
    ["en", "English"],
    ["es", "Español"],
    ["fr", "Français"],
    ["it", "Italiano"],
    ["nl", "Nederlands"],
    ["pl", "Polski"],
    ["pt", "Português"],
    ["tr", "Türkçe"],
    ["uk", "Українська"],
    ["ru", "Русский"],
    ["ar", "العربية"],
    ["fa", "فارسی"],
    ["hi", "हिन्दी"],
    ["ja", "日本語"],
    ["ko", "한국어"],
    ["zh", "中文"],
];

export const baseLanguage = (code: string): string => code.toLowerCase().split(/[-_]/)[0] ?? "";

export function languageName(code: string): string {
    const base = baseLanguage(code);
    return SPOKEN_LANGUAGES.find(([known]) => known === base)?.[1] ?? code;
}

/** Everyday words that hardly occur in the other languages. Technical English in a German answer has none. */
const COMMON_WORDS: Readonly<Record<string, ReadonlySet<string>>> = Object.fromEntries(
    Object.entries({
        de: "der die das und ist nicht ein eine einen du dir dein wie mit für auf dem den zu wenn dann auch kann im oder wird hast was noch sich nur aber",
        en: "the and is not an you your how with for on to of if then also can it this that what are do does would which in or be have",
        es: "el los las es una que con para en si como tu está qué pero más del al por lo se y",
        fr: "le les et est pas une que avec pour dans si comment tu ton des du ce mais plus sur au qui ne je",
        it: "il lo gli è non una che di con per nel se come tuo questo ma più del della sono hai",
        nl: "het een niet je jouw hoe wat met voor op dat maar ook als dan zijn naar van kun",
        pl: "jest nie to na jak co do się czy ale dla tego twój który możesz w z i",
        pt: "os as não uma que com para em se como você seu está mas mais do da no na é um ao",
        tr: "ve bir bu ne için ile değil mi nasıl da de var çok sen olarak daha gibi ama hangi",
    }).map(([language, words]) => [language, new Set(words.split(" "))]),
);

function scriptLanguage(text: string): string | null {
    const count = (pattern: RegExp) => text.match(pattern)?.length ?? 0;
    const letters = count(/\p{L}/gu);
    if (!letters) return null;
    const share = (pattern: RegExp) => count(pattern) / letters;
    if (share(/[\u3040-\u30ff]/g) > 0.1) return "ja";
    if (share(/[\uac00-\ud7af]/g) > 0.3) return "ko";
    if (share(/[\u4e00-\u9fff]/g) > 0.3) return "zh";
    if (share(/[\u0900-\u097f]/g) > 0.3) return "hi";
    if (share(/[\u0600-\u06ff]/g) > 0.3) return /[پچژگک]/.test(text) ? "fa" : "ar";
    if (share(/[\u0400-\u04ff]/g) > 0.3) return /[іїєґ]/i.test(text) ? "uk" : "ru";
    return null;
}

/** The language a text is written in, or `fallback` when there is too little to go by. */
export function detectLanguage(text: string, fallback: string): string {
    const prose = text.replace(/```[\s\S]*?(```|$)/g, " ").replace(/`[^`]*`/g, " ");
    const byScript = scriptLanguage(prose);
    // A text in the fallback's own script says nothing new (Arabic letters without a Persian one, say).
    if (byScript) return byScript === "ar" && baseLanguage(fallback) === "fa" ? "fa" : byScript;
    const words = prose.toLowerCase().match(/\p{L}+/gu) ?? [];
    const score = (language: string) => {
        const common = COMMON_WORDS[language];
        return common ? words.filter(word => common.has(word)).length : 0;
    };
    const own = baseLanguage(fallback);
    let best = own;
    let bestScore = score(own) + 1;
    for (const language of Object.keys(COMMON_WORDS)) {
        const points = score(language);
        if (points > bestScore) {
            best = language;
            bestScore = points;
        }
    }
    return best === own ? fallback : best;
}
