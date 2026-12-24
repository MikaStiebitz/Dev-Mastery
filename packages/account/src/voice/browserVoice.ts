"use client";

import { speechLocale } from "../speech";
import { baseLanguage } from "./languages";

/**
 * The browser's own voices, and which of them to use.
 *
 * Every system brings many, and the first one in the list is usually the worst: on a Mac Chrome lists the
 * small 1990s-sounding ones ("Anna", "Eddy", "Grandma") before Google's, and Windows has the old "Hedda"
 * next to the natural "Katja". So voices are ranked by what their names give away about how they are made.
 */

/** Joke and effect voices of macOS, and its "Eloquence" family, the most robotic ones there are. */
const ROBOTIC =
    /\b(albert|bad news|bahh|bells|boing|bubbles|cellos|fred|good news|jester|junior|kathy|organ|ralph|superstar|trinoids|whisper|wobble|zarvox|eddy|flo|grandma|grandpa|oma|opa|reed|rocko|sandy|shelley)\b|eloquence|espeak/i;

/** How natural a voice probably sounds. Exported for tests. */
export function voiceScore(voice: Pick<SpeechSynthesisVoice, "name" | "voiceURI" | "lang" | "localService">): number {
    const names = `${voice.name} ${voice.voiceURI}`;
    if (ROBOTIC.test(names)) return -100;
    let score = 0;
    if (/natural|neural|siri/i.test(names)) score += 100;
    else if (/premium/i.test(names)) score += 95;
    else if (/enhanced|erweitert|mejorada|aprimorada|amélioré|gelişmiş/i.test(names)) score += 80;
    else if (/^google\b/i.test(voice.name)) score += 70;
    else if (!voice.localService) score += 60;
    else if (/compact/i.test(names)) score += 5;
    else score += 10;
    return score;
}

export function canSpeak(): boolean {
    return typeof window !== "undefined" && "speechSynthesis" in window;
}

const localeOf = (voice: SpeechSynthesisVoice) => voice.lang.toLowerCase().replace("_", "-");

/** The voices for a language, the most natural first; the region that fits breaks ties. */
export function browserVoices(language: string): SpeechSynthesisVoice[] {
    if (!canSpeak()) return [];
    const locale = speechLocale(language).toLowerCase();
    const base = baseLanguage(language);
    const rank = (voice: SpeechSynthesisVoice) => voiceScore(voice) + (localeOf(voice) === locale ? 15 : 0);
    return window.speechSynthesis
        .getVoices()
        .filter(voice => baseLanguage(localeOf(voice)) === base)
        .sort((a, b) => rank(b) - rank(a));
}

export function pickBrowserVoice(language: string, chosen?: string): SpeechSynthesisVoice | undefined {
    const voices = browserVoices(language);
    return voices.find(voice => voice.voiceURI === chosen) ?? voices[0];
}

/** Call `listener` when the browser has (more of) its voice list; Chrome loads it after the page. */
export function onVoicesChanged(listener: () => void): () => void {
    if (!canSpeak() || typeof window.speechSynthesis.addEventListener !== "function") return () => undefined;
    window.speechSynthesis.addEventListener("voiceschanged", listener);
    return () => window.speechSynthesis.removeEventListener("voiceschanged", listener);
}

/**
 * Call from a click or tap. Safari (and iOS in particular) only lets a page speak once the person has done
 * something on it, and an answer read out later in a conversation does not count as that. It also asks
 * Chrome to load its voice list early.
 */
export function primeBrowserVoice(): void {
    if (!canSpeak()) return;
    const synth = window.speechSynthesis;
    synth.getVoices();
    if (synth.speaking || synth.pending) return;
    const silent = new SpeechSynthesisUtterance(" ");
    silent.volume = 0;
    synth.speak(silent);
}
