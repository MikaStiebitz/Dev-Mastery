"use client";

/**
 * Speaking to the tutor and hearing it, at no cost wherever the browser can do it itself.
 *
 * Dictation uses the browser's own speech recognition (Chrome, Edge, Safari) and costs nothing. A
 * browser without it (Firefox) records instead, and the recording goes to the Worker's speech-to-text
 * (Whisper on Workers AI, about 0.05 cents a minute, counted against the daily allowance). Reading an
 * answer aloud is always the browser's own speech synthesis.
 */

interface RecognitionResult {
    readonly isFinal: boolean;
    readonly 0: { transcript: string };
}

interface RecognitionEvent {
    readonly resultIndex: number;
    readonly results: ArrayLike<RecognitionResult>;
}

interface Recognition {
    lang: string;
    continuous: boolean;
    interimResults: boolean;
    onresult: ((event: RecognitionEvent) => void) | null;
    onerror: ((event: { error: string }) => void) | null;
    onend: (() => void) | null;
    start(): void;
    stop(): void;
    abort(): void;
}

type RecognitionConstructor = new () => Recognition;

function recognitionConstructor(): RecognitionConstructor | null {
    if (typeof window === "undefined") return null;
    const w = window as unknown as {
        SpeechRecognition?: RecognitionConstructor;
        webkitSpeechRecognition?: RecognitionConstructor;
    };
    return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
}

/**
 * Set once the browser's own recognition turned out not to work here (Brave and other Chromium
 * builds without Google's speech service answer "network", Safari with Siri and dictation switched
 * off answers "service-not-allowed"). From then on this page records for the Worker instead.
 */
let nativeRecognitionBroken = false;

/** Errors of the browser's recognition after which recording (Worker speech-to-text) still works. */
export const RECOGNITION_FALLBACK_ERRORS: ReadonlySet<string> = new Set([
    "network",
    "service-not-allowed",
    "language-not-supported",
]);

export function disableNativeRecognition(): void {
    nativeRecognitionBroken = true;
}

/** Can this browser turn speech into text by itself? */
export function canRecognizeSpeech(): boolean {
    return !nativeRecognitionBroken && recognitionConstructor() !== null;
}

/** Can it record, for the Worker's speech-to-text? */
export function canRecord(): boolean {
    return (
        typeof window !== "undefined" && typeof MediaRecorder !== "undefined" && !!navigator.mediaDevices?.getUserMedia
    );
}

/** Can it read text aloud? */
export function canSpeak(): boolean {
    return typeof window !== "undefined" && "speechSynthesis" in window;
}

/** A language code as speech engines want it: "de" becomes "de-DE". */
export function speechLocale(language: string): string {
    if (language.includes("-")) return language;
    const regions: Record<string, string> = {
        de: "de-DE",
        en: "en-US",
        es: "es-ES",
        fr: "fr-FR",
        it: "it-IT",
        pt: "pt-BR",
        nl: "nl-NL",
        pl: "pl-PL",
        tr: "tr-TR",
        ru: "ru-RU",
        uk: "uk-UA",
        ar: "ar-SA",
        fa: "fa-IR",
        hi: "hi-IN",
        zh: "zh-CN",
        ja: "ja-JP",
        ko: "ko-KR",
    };
    return regions[language] ?? language;
}

export interface DictationHandlers {
    /** The words so far, while the learner is still speaking. */
    onInterim(text: string): void;
    /** The words of one finished phrase. */
    onFinal(text: string): void;
    /** Listening stopped (silence, `stop()`, or an error after `onError`). */
    onEnd(): void;
    onError(code: string): void;
}

/**
 * Listen with the browser's speech recognition until the learner pauses (or `stop()`). Returns the
 * stop function, or null when the browser cannot.
 */
export function startDictation(language: string, handlers: DictationHandlers): (() => void) | null {
    const Ctor = recognitionConstructor();
    if (!Ctor) return null;
    const recognition = new Ctor();
    recognition.lang = speechLocale(language);
    recognition.continuous = false;
    recognition.interimResults = true;
    // Safari often ends without ever marking a result final, so the last words still in progress
    // count as said when listening ends.
    let pending = "";
    recognition.onresult = event => {
        let interim = "";
        for (let i = event.resultIndex; i < event.results.length; i += 1) {
            const result = event.results[i]!;
            if (result.isFinal) {
                pending = "";
                const text = result[0].transcript.trim();
                if (text) handlers.onFinal(text);
            } else interim += result[0].transcript;
        }
        if (interim.trim()) {
            pending = interim.trim();
            handlers.onInterim(pending);
        }
    };
    recognition.onerror = event => {
        pending = "";
        handlers.onError(event.error);
    };
    recognition.onend = () => {
        if (pending) handlers.onFinal(pending);
        pending = "";
        handlers.onEnd();
    };
    try {
        recognition.start();
    } catch {
        return null;
    }
    return () => {
        try {
            recognition.stop();
        } catch {
            // Already stopped.
        }
    };
}

/** The longest recording sent to speech-to-text; the recorder stops by itself after it. */
export const MAX_RECORDING_MS = 60_000;

export interface Recording {
    /** Stop and get the audio (null when nothing was recorded). */
    stop(): Promise<Blob | null>;
    /** Stop and throw the audio away. */
    cancel(): void;
}

/** Record from the microphone, for the Worker's speech-to-text. Rejects when access is refused. */
export async function startRecording(onAutoStop: () => void): Promise<Recording> {
    const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    const type = ["audio/webm;codecs=opus", "audio/ogg;codecs=opus", "audio/mp4"].find(
        candidate => typeof MediaRecorder.isTypeSupported !== "function" || MediaRecorder.isTypeSupported(candidate),
    );
    const recorder = new MediaRecorder(stream, type ? { mimeType: type, audioBitsPerSecond: 32_000 } : undefined);
    const chunks: Blob[] = [];
    recorder.ondataavailable = event => {
        if (event.data.size > 0) chunks.push(event.data);
    };
    const release = () => stream.getTracks().forEach(track => track.stop());
    const timer = window.setTimeout(onAutoStop, MAX_RECORDING_MS);
    recorder.start();
    return {
        stop: () =>
            new Promise(resolve => {
                window.clearTimeout(timer);
                if (recorder.state === "inactive") {
                    release();
                    resolve(null);
                    return;
                }
                recorder.onstop = () => {
                    release();
                    resolve(chunks.length ? new Blob(chunks, { type: recorder.mimeType || "audio/webm" }) : null);
                };
                recorder.stop();
            }),
        cancel: () => {
            window.clearTimeout(timer);
            recorder.onstop = null;
            if (recorder.state !== "inactive") recorder.stop();
            release();
        },
    };
}

/** An answer as it should sound: no Markdown marks, code read as words. */
export function speakableText(markdown: string): string {
    return markdown
        .replace(/```[\s\S]*?```/g, " ")
        .replace(/`([^`]+)`/g, "$1")
        .replace(/\*\*([^*]+)\*\*/g, "$1")
        .replace(/^\s*[-•]\s+/gm, "")
        .replace(/[*_#>]/g, "")
        .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
        .replace(/\s+/g, " ")
        .trim();
}

/**
 * An answer in pieces of at most about 180 characters, cut at sentence ends where possible. Chrome
 * stops a single long utterance after about 15 seconds without ever saying it ended, which used to
 * leave voice chat waiting forever.
 */
export function speechChunks(text: string, max = 180): string[] {
    const sentences = text.match(/[^.!?…]+[.!?…]*\s*|[.!?…]+\s*/g) ?? [];
    const out: string[] = [];
    let current = "";
    const push = (piece: string) => {
        const trimmed = piece.trim();
        if (trimmed) out.push(trimmed);
    };
    for (const sentence of sentences) {
        if (current && current.length + sentence.length > max) {
            push(current);
            current = "";
        }
        if (sentence.length <= max) {
            current += sentence;
            continue;
        }
        // One very long sentence: cut it between words.
        let rest = sentence;
        while (rest.length > max) {
            const cut = rest.lastIndexOf(" ", max);
            const at = cut > max / 2 ? cut : max;
            push(rest.slice(0, at));
            rest = rest.slice(at);
        }
        current = rest;
    }
    push(current);
    return out;
}

function pickVoice(synth: SpeechSynthesis, language: string): SpeechSynthesisVoice | undefined {
    const voices = synth.getVoices();
    const locale = speechLocale(language).toLowerCase();
    const base = locale.split("-")[0]!;
    const matches = voices.filter(voice => voice.lang.toLowerCase().replace("_", "-") === locale);
    const near = matches.length
        ? matches
        : voices.filter(voice => voice.lang.toLowerCase().replace("_", "-").split("-")[0] === base);
    return near.find(voice => voice.localService) ?? near[0];
}

// The utterances being spoken. Chrome forgets an utterance nobody holds on to and then never fires
// its end event, so they are kept here until they finish.
let speaking: SpeechSynthesisUtterance[] = [];
let speechRun = 0;

/**
 * Call from a click or tap. Safari (and iOS in particular) only lets a page speak once the person
 * has done something on it, and an answer read out later in voice chat does not count as that.
 * It also asks Chrome to load its voice list early.
 */
export function primeSpeech(): void {
    if (!canSpeak()) return;
    const synth = window.speechSynthesis;
    synth.getVoices();
    if (synth.speaking || synth.pending) return;
    const silent = new SpeechSynthesisUtterance(" ");
    silent.volume = 0;
    synth.speak(silent);
}

/**
 * Read text aloud in the language. `onEnd(true)` once all of it was said, `onEnd(false)` when it was
 * stopped or failed. Returns false when the browser cannot speak.
 */
export function speak(text: string, language: string, onEnd: (finished: boolean) => void): boolean {
    if (!canSpeak()) return false;
    const synth = window.speechSynthesis;
    const run = ++speechRun;
    const parts = speechChunks(speakableText(text));
    const busy = synth.speaking || synth.pending;
    synth.cancel();
    let ended = false;
    const finish = (finished: boolean) => {
        if (ended) return;
        ended = true;
        if (run === speechRun) speaking = [];
        onEnd(finished);
    };
    if (!parts.length) {
        finish(true);
        return true;
    }
    const locale = speechLocale(language);
    const voice = pickVoice(synth, language);
    const utterances = parts.map((part, index) => {
        const utterance = new SpeechSynthesisUtterance(part);
        utterance.lang = voice?.lang ?? locale;
        if (voice) utterance.voice = voice;
        utterance.onend = () => {
            if (index === parts.length - 1) finish(run === speechRun);
        };
        utterance.onerror = event => {
            if (event.error !== "interrupted" && event.error !== "canceled" && run === speechRun) synth.cancel();
            finish(false);
        };
        return utterance;
    });
    speaking = utterances;
    const start = () => {
        if (run !== speechRun) return;
        // Chrome can be left paused after a cancel; speaking then does nothing until resumed.
        synth.resume();
        for (const utterance of utterances) synth.speak(utterance);
    };
    // Chrome drops an utterance queued in the same moment as a cancel of an earlier one.
    if (busy) window.setTimeout(start, 80);
    else start();
    return true;
}

export function stopSpeaking(): void {
    if (!canSpeak()) return;
    speechRun += 1;
    window.speechSynthesis.cancel();
}
