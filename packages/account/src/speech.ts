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

/** Can this browser turn speech into text by itself? */
export function canRecognizeSpeech(): boolean {
    return recognitionConstructor() !== null;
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
    recognition.onresult = event => {
        let interim = "";
        for (let i = event.resultIndex; i < event.results.length; i += 1) {
            const result = event.results[i]!;
            if (result.isFinal) handlers.onFinal(result[0].transcript.trim());
            else interim += result[0].transcript;
        }
        if (interim) handlers.onInterim(interim.trim());
    };
    recognition.onerror = event => handlers.onError(event.error);
    recognition.onend = () => handlers.onEnd();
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

/** Read text aloud in the language; `onEnd` when done or stopped. Returns false when it cannot. */
export function speak(text: string, language: string, onEnd: () => void): boolean {
    if (!canSpeak()) return false;
    const synth = window.speechSynthesis;
    synth.cancel();
    const utterance = new SpeechSynthesisUtterance(speakableText(text));
    const locale = speechLocale(language);
    utterance.lang = locale;
    const voice =
        synth.getVoices().find(v => v.lang === locale) ?? synth.getVoices().find(v => v.lang.startsWith(language));
    if (voice) utterance.voice = voice;
    utterance.onend = onEnd;
    utterance.onerror = onEnd;
    synth.speak(utterance);
    return true;
}

export function stopSpeaking(): void {
    if (canSpeak()) window.speechSynthesis.cancel();
}
