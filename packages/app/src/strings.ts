import { fillTemplate } from "@mastery/i18n/fillTemplate";
import { catalogString } from "@mastery/i18n/text";

/**
 * The framework's own strings: the app switcher, the way back to the hub, the course tiers and the
 * placement question. English and German are written here, the other languages come from the shared
 * catalogs (packages/i18n/src/locales, docs/translations.md). An app can override any string with
 * `messages`, like `@mastery/account`'s dialog.
 */

export const appStringsEn = {
    "hub.name": "Dev Mastery",
    "hub.back": "All apps",
    "hub.backHint": "Back to Dev Mastery, the hub of every app",
    "hub.tip": "Dev Mastery: all apps",
    "github.star": "Star on GitHub",
    "github.stars": "{count} stars on GitHub",
    "switcher.label": "Switch app",
    "switcher.apps": "Apps",
    "switcher.title": "Mastery apps",
    "switcher.hub": "Dev Mastery hub",
    "switcher.hubHint": "Progress, account and every app",
    "switcher.current": "You are here",
    "switcher.soon": "Coming soon",

    "nav.more": "More",
    "nav.menu": "Menu",
    "language.loading": "Loading {language}…",
    "language.failed": "Could not load {language}. Check your connection and try again.",

    "tier.beginner": "Beginner",
    "tier.advanced": "Advanced",
    "tier.pro": "Pro",

    "placement.title": "Where do you want to start?",
    "placement.intro": "A few quick questions, so you do not have to sit through what you already know.",
    "placement.result": "Our suggestion: {tier}.",
    "placement.start": "Start {course}",
    "placement.skip": "Start from the beginning",
    "placement.dismiss": "Hide the question",
    "placement.question": "Question {index} of {count}",
    "placement.dialog.title": "What is your level?",
    "placement.dialog.intro": "Pick where you stand and you start there. Every course stays open to you later.",
    "placement.hint.beginner": "I am just starting out",
    "placement.hint.advanced": "I know the basics",
    "placement.hint.pro": "I use it every day",
    "placement.levels": "{count} levels",
    "placement.unsure": "Not sure? Answer a few questions",
    "placement.back": "Back",
    "placement.later": "Decide later",
    "quiz.start": "Quick test, one minute",
    "quiz.startHint": "{count} short questions. You see what you know and where to start.",
    "quiz.progress": "Question {index} of {count}",
    "quiz.timeLeft": "{seconds} s left",
    "quiz.timeLabel": "Time left",
    "quiz.timeCall": "{seconds} seconds left",
    "quiz.skip": "I don't know",
    "quiz.cancel": "Stop the test",
    "quiz.timeUp": "Time is up. Questions left open count as not known yet.",
    "quiz.score": "{correct} of {total} right",
    "quiz.known": "You already know",
    "quiz.missed": "You learn here",
    "quiz.noneKnown": "Nothing yet, and that is fine: the first course starts at zero.",
    "quiz.allKnown": "Nothing missed. Impressive.",
    "quiz.review": "See the answers",
    "quiz.yourAnswer": "Your answer",
    "quiz.rightAnswer": "Right answer",
    "quiz.noAnswer": "no answer",
    "quiz.retake": "Take the test again",
    "quiz.choose": "Or choose yourself",
    "quiz.button": "Test your level (1 min)",
    "quiz.dialogTitle": "Where do you stand?",
    "quiz.dialogIntro":
        "A one-minute spot check across the whole app. Your progress stays as it is; the test only opens courses.",
    "quiz.startCourse": "Start with {course}",
    "cheat.search": "Search the cheat sheet",
    "cheat.empty": "Nothing matches. Try a shorter word.",
    "cheat.copy": "Copy",
    "cheat.copied": "Copied",
} as const;

export type AppStringKey = keyof typeof appStringsEn;

export const appStringsDe: Record<AppStringKey, string> = {
    "hub.name": "Dev Mastery",
    "hub.back": "Alle Apps",
    "hub.backHint": "Zurück zu Dev Mastery, dem Hub aller Apps",
    "hub.tip": "Dev Mastery: alle Apps",
    "github.star": "Auf GitHub einen Stern geben",
    "github.stars": "{count} Sterne auf GitHub",
    "switcher.label": "App wechseln",
    "switcher.apps": "Apps",
    "switcher.title": "Mastery-Apps",
    "switcher.hub": "Dev-Mastery-Hub",
    "switcher.hubHint": "Fortschritt, Konto und alle Apps",
    "switcher.current": "Du bist hier",
    "switcher.soon": "Bald",

    "nav.more": "Mehr",
    "nav.menu": "Menü",
    "language.loading": "{language} wird geladen…",
    "language.failed": "{language} konnte nicht geladen werden. Prüfe deine Verbindung und versuch es nochmal.",

    "tier.beginner": "Einsteiger",
    "tier.advanced": "Fortgeschritten",
    "tier.pro": "Profi",

    "placement.title": "Wo möchtest du einsteigen?",
    "placement.intro": "Ein paar kurze Fragen, damit du nicht durcharbeiten musst, was du schon kannst.",
    "placement.result": "Unser Vorschlag: {tier}.",
    "placement.start": "{course} starten",
    "placement.skip": "Von vorn beginnen",
    "placement.dismiss": "Frage ausblenden",
    "placement.question": "Frage {index} von {count}",
    "placement.dialog.title": "Wie fit bist du schon?",
    "placement.dialog.intro":
        "Such dir aus, wo du stehst, dann startest du dort. Jeden Kurs kannst du später trotzdem öffnen.",
    "placement.hint.beginner": "Ich fange gerade an",
    "placement.hint.advanced": "Ich kenne die Grundlagen",
    "placement.hint.pro": "Ich nutze es täglich",
    "placement.levels": "{count} Level",
    "placement.unsure": "Unsicher? Beantworte ein paar Fragen",
    "placement.back": "Zurück",
    "placement.later": "Später entscheiden",
    "quiz.start": "Schnelltest, eine Minute",
    "quiz.startHint": "{count} kurze Fragen. Du siehst, was du schon kannst und wo du einsteigst.",
    "quiz.progress": "Frage {index} von {count}",
    "quiz.timeLeft": "noch {seconds} s",
    "quiz.timeLabel": "Restzeit",
    "quiz.timeCall": "Noch {seconds} Sekunden",
    "quiz.skip": "Weiß ich nicht",
    "quiz.cancel": "Test abbrechen",
    "quiz.timeUp": "Die Zeit ist um. Offene Fragen zählen als noch nicht gewusst.",
    "quiz.score": "{correct} von {total} richtig",
    "quiz.known": "Das kannst du schon",
    "quiz.missed": "Das lernst du hier",
    "quiz.noneKnown": "Noch nichts, und das ist okay: der erste Kurs fängt bei null an.",
    "quiz.allKnown": "Nichts daneben. Stark.",
    "quiz.review": "Antworten ansehen",
    "quiz.yourAnswer": "Deine Antwort",
    "quiz.rightAnswer": "Richtig",
    "quiz.noAnswer": "keine Antwort",
    "quiz.retake": "Test wiederholen",
    "quiz.choose": "Oder selbst wählen",
    "quiz.button": "Wissen testen (1 Min.)",
    "quiz.dialogTitle": "Wo stehst du?",
    "quiz.dialogIntro":
        "Eine Minute Stichproben aus der ganzen App. Dein Fortschritt bleibt, der Test öffnet nur Kurse.",
    "quiz.startCourse": "Mit {course} starten",
    "cheat.search": "Spickzettel durchsuchen",
    "cheat.empty": "Nichts gefunden. Probiere ein kürzeres Wort.",
    "cheat.copy": "Kopieren",
    "cheat.copied": "Kopiert",
};

const BUILT_IN: Readonly<Record<string, Readonly<Record<AppStringKey, string>>>> = {
    en: appStringsEn,
    de: appStringsDe,
};

export type AppTranslate = (key: AppStringKey, values?: Readonly<Record<string, string | number>>) => string;

export function createAppTranslator(language: string, messages?: Partial<Record<AppStringKey, string>>): AppTranslate {
    const table = BUILT_IN[language];
    return (key, values) => {
        const text = messages?.[key] ?? table?.[key] ?? catalogString(language, `app:${key}`) ?? appStringsEn[key];
        return fillTemplate(text, values ?? {}, language);
    };
}
