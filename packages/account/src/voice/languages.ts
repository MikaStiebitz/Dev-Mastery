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

/** What the tutor says when somebody tries out its voice, in each of them. */
export const GREETINGS: Readonly<Record<string, string>> = {
    de: "Hallo! Ich bin dein Tutor. Was möchtest du heute lernen?",
    en: "Hi! I am your tutor. What would you like to learn today?",
    es: "¡Hola! Soy tu tutor. ¿Qué te gustaría aprender hoy?",
    fr: "Bonjour ! Je suis ton tuteur. Que veux-tu apprendre aujourd'hui ?",
    it: "Ciao! Sono il tuo tutor. Che cosa vuoi imparare oggi?",
    nl: "Hallo! Ik ben je tutor. Wat wil je vandaag leren?",
    pl: "Cześć! Jestem twoim tutorem. Czego chcesz się dziś nauczyć?",
    pt: "Oi! Eu sou o seu tutor. O que você quer aprender hoje?",
    tr: "Merhaba! Ben senin öğretmeninim. Bugün ne öğrenmek istersin?",
    uk: "Привіт! Я твій наставник. Що ти хочеш вивчити сьогодні?",
    ru: "Привет! Я твой наставник. Что ты хочешь изучить сегодня?",
    ar: "مرحبًا! أنا معلّمك. ماذا تريد أن تتعلّم اليوم؟",
    fa: "سلام! من مربی شما هستم. امروز می‌خواهید چه چیزی یاد بگیرید؟",
    hi: "नमस्ते! मैं आपका ट्यूटर हूँ। आज आप क्या सीखना चाहेंगे?",
    ja: "こんにちは！あなたの先生です。今日は何を学びたいですか？",
    ko: "안녕하세요! 저는 당신의 튜터예요. 오늘은 무엇을 배우고 싶나요?",
    zh: "你好！我是你的导师。今天想学什么？",
};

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
