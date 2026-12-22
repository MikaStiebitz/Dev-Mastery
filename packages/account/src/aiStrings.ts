import { fillTemplate } from "@mastery/i18n/fillTemplate";

/** The AI tutor's own strings. A language not listed here falls back to English. */

export const aiStringsEn = {
    launcher: "AI tutor",
    launcherLevel: "Help with this level",
    title: "AI tutor",
    subtitle: "Asks you questions and gives hints, never the finished solution.",
    close: "Close",
    clear: "New conversation",
    remaining: "{count} questions left today",
    remainingOne: "1 question left today",
    fieldLabel: "Ask anything about {subject}",
    placeholder: "Ask a question…",
    placeholderLevel: "Ask about this level…",
    send: "Send",
    stop: "Stop",
    dictate: "Dictate",
    dictateStop: "Stop dictating",
    listening: "Listening…",
    transcribing: "Turning speech into text…",
    voiceMode: "Voice chat",
    voiceModeOn: "Voice chat is on: answers are read aloud, then I listen again.",
    readAloud: "Read aloud",
    stopReading: "Stop reading",
    you: "You",
    tutor: "Tutor",
    thinking: "Thinking…",
    actionHint: "Give me a hint",
    actionExplain: "Explain the task differently",
    actionCheck: "What's off in my attempt?",
    suggestionWhat: "What can I learn here?",
    suggestionStart: "Where should I start?",
    emptyLevel:
        "Stuck? Ask for a hint, or have the task explained in other words. I'll lead you to the solution, you find it yourself.",
    emptyGeneral: "Ask me anything about {subject}. I explain concepts and help you get unstuck.",
    cachedNote: "Shared explanation, did not count against your questions",
    lockedTitle: "Your AI tutor comes with Pro",
    lockedBody:
        "Hints that fit your attempt, explanations in other words, a chat on every page, dictation and voice chat. In every Dev Mastery app.",
    lockedSoon: "Pro opens soon.",
    lockedDemoQuestion: "Why doesn't my command work?",
    lockedDemoAnswer: "Look at the last line of the output. It names what is still missing. What would you try?",
    lockedMore: "Also in Pro: the hardest course of nine apps, five skins and the supporter badge.",
    lockedPrice: "{price} once, no subscription",
    getPro: "Get Pro",
    signIn: "Sign in",
    signInBody: "Sign in to try the tutor for free, or to use your Pro.",
    trialLeft: "{count} free answers left",
    trialLeftOne: "1 free answer left",
    trialOverTitle: "That was your last free answer",
    trialOverBody: "With Pro the tutor answers up to 30 questions a day, on every page of every app.",
    trialUsed: "Your free answers are used up.",
    askTutor: "Still stuck? Ask the tutor",
    errorQuota: "That was all {limit} questions for today. Your tutor is back tomorrow.",
    errorBusy: "The tutor is taking a break for today. Try again later.",
    errorPro: "The AI tutor is part of Pro.",
    errorRate: "One moment, that was a lot at once. Try again in a few seconds.",
    errorNetwork: "No connection to the tutor. Check your internet and try again.",
    errorGeneric: "The tutor could not answer. Try again in a moment.",
    errorMic: "The microphone is blocked. Allow it in your browser to dictate.",
    errorNoSpeech: "I did not hear anything. Try again.",
    errorDictation: "Dictation does not work in this browser. Type your question instead.",
    errorNoMic: "No microphone found. Plug one in or check your sound settings.",
    tapToTalk: "Tap the microphone when you want to answer.",
    recordingHint: "Listening… tap the microphone when you are done.",
    privacy:
        "Your question and the visible text of this page go to the tutor (Cloudflare Workers AI). Nothing is stored.",
    offInExam: "The tutor is off during exams.",
};

export type AiStringKey = keyof typeof aiStringsEn;

export const aiStringsDe: Readonly<Record<AiStringKey, string>> = {
    launcher: "KI-Tutor",
    launcherLevel: "Hilfe zu diesem Level",
    title: "KI-Tutor",
    subtitle: "Stellt dir Fragen und gibt Tipps, nie die fertige Lösung.",
    close: "Schließen",
    clear: "Neues Gespräch",
    remaining: "Noch {count} Fragen heute",
    remainingOne: "Noch 1 Frage heute",
    fieldLabel: "Frag alles zu {subject}",
    placeholder: "Stell deine Frage …",
    placeholderLevel: "Frag zu diesem Level …",
    send: "Senden",
    stop: "Stopp",
    dictate: "Diktieren",
    dictateStop: "Diktat beenden",
    listening: "Ich höre zu …",
    transcribing: "Sprache wird zu Text …",
    voiceMode: "Sprachchat",
    voiceModeOn: "Sprachchat ist an: Antworten werden vorgelesen, danach höre ich wieder zu.",
    readAloud: "Vorlesen",
    stopReading: "Vorlesen stoppen",
    you: "Du",
    tutor: "Tutor",
    thinking: "Denkt nach …",
    actionHint: "Gib mir einen Tipp",
    actionExplain: "Erklär die Aufgabe anders",
    actionCheck: "Was stimmt an meinem Versuch nicht?",
    suggestionWhat: "Was lerne ich hier?",
    suggestionStart: "Wo fange ich am besten an?",
    emptyLevel:
        "Hängst du fest? Hol dir einen Tipp oder lass dir die Aufgabe anders erklären. Ich führe dich zur Lösung, finden tust du sie selbst.",
    emptyGeneral: "Frag mich alles zu {subject}. Ich erkläre Begriffe und helfe dir weiter, wenn du festhängst.",
    cachedNote: "Gemeinsame Erklärung, zählt nicht zu deinen Fragen",
    lockedTitle: "Dein KI-Tutor kommt mit Pro",
    lockedBody:
        "Tipps passend zu deinem Versuch, Erklärungen in anderen Worten, ein Chat auf jeder Seite, Diktieren und Sprachchat. In jeder Dev-Mastery-App.",
    lockedSoon: "Pro startet bald.",
    lockedDemoQuestion: "Warum klappt mein Befehl nicht?",
    lockedDemoAnswer: "Schau dir die letzte Zeile der Ausgabe an. Da steht, was noch fehlt. Was würdest du probieren?",
    lockedMore: "Außerdem in Pro: der schwerste Kurs in neun Apps, fünf Skins und das Supporter-Abzeichen.",
    lockedPrice: "Einmalig {price}, kein Abo",
    getPro: "Pro holen",
    signIn: "Anmelden",
    signInBody: "Melde dich an, um den Tutor kostenlos auszuprobieren oder dein Pro zu nutzen.",
    trialLeft: "Noch {count} kostenlose Antworten",
    trialLeftOne: "Noch 1 kostenlose Antwort",
    trialOverTitle: "Das war deine letzte Gratis-Antwort",
    trialOverBody: "Mit Pro beantwortet der Tutor bis zu 30 Fragen am Tag, auf jeder Seite jeder App.",
    trialUsed: "Deine Gratis-Antworten sind aufgebraucht.",
    askTutor: "Kommst du nicht weiter? Frag den Tutor",
    errorQuota: "Das waren alle {limit} Fragen für heute. Morgen ist dein Tutor wieder da.",
    errorBusy: "Der Tutor macht für heute Pause. Versuch es später noch mal.",
    errorPro: "Der KI-Tutor gehört zu Pro.",
    errorRate: "Kurz durchatmen, das war viel auf einmal. Versuch es in ein paar Sekunden noch mal.",
    errorNetwork: "Keine Verbindung zum Tutor. Prüf dein Internet und versuch es noch mal.",
    errorGeneric: "Der Tutor konnte gerade nicht antworten. Versuch es gleich noch mal.",
    errorMic: "Das Mikrofon ist blockiert. Erlaube es im Browser, um zu diktieren.",
    errorNoSpeech: "Ich habe nichts gehört. Versuch es noch mal.",
    errorDictation: "Diktieren klappt in diesem Browser nicht. Tipp deine Frage ein.",
    errorNoMic: "Kein Mikrofon gefunden. Schließ eins an oder prüf deine Toneinstellungen.",
    tapToTalk: "Tippe aufs Mikrofon, wenn du antworten willst.",
    recordingHint: "Ich höre zu … tippe aufs Mikrofon, wenn du fertig bist.",
    privacy:
        "Deine Frage und der sichtbare Text dieser Seite gehen an den Tutor (Cloudflare Workers AI). Gespeichert wird nichts.",
    offInExam: "In Prüfungen ist der Tutor aus.",
};

const STRINGS: Readonly<Record<string, Readonly<Record<AiStringKey, string>>>> = { en: aiStringsEn, de: aiStringsDe };

export type AiTranslate = (key: AiStringKey, values?: Readonly<Record<string, string | number>>) => string;

export function createAiTranslator(language: string): AiTranslate {
    const own = STRINGS[language] ?? STRINGS[language.split("-")[0] ?? ""] ?? aiStringsEn;
    return (key, values) => {
        const template = own[key] ?? aiStringsEn[key];
        return values ? fillTemplate(template, values, language) : template;
    };
}

/** What the tutor is about, per app, in the learner's words (German and English). */
export const AI_SUBJECT_LABELS: Readonly<Record<string, { en: string; de: string }>> = {
    hub: { en: "coding and the Dev Mastery apps", de: "Programmieren und die Dev-Mastery-Apps" },
    git: { en: "Git", de: "Git" },
    sql: { en: "SQL", de: "SQL" },
    terminal: { en: "the terminal", de: "das Terminal" },
    api: { en: "APIs and HTTP", de: "APIs und HTTP" },
    frontend: { en: "HTML, CSS and Tailwind", de: "HTML, CSS und Tailwind" },
    python: { en: "Python", de: "Python" },
    rust: { en: "Rust", de: "Rust" },
    agentic: { en: "prompting and AI agents", de: "Prompting und KI-Agenten" },
    math: { en: "maths", de: "Mathe" },
    robotics: { en: "robotics", de: "Robotik" },
    network: { en: "networking", de: "Netzwerke" },
};
