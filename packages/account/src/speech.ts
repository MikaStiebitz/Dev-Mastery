"use client";

/**
 * Listening to the learner, at no cost wherever the browser can do it itself. (Speaking is in `voice/`.)
 *
 * Dictation uses the browser's own speech recognition (Chrome, Edge, Safari) and costs nothing. A
 * browser without it (Firefox) records instead, and the recording goes to the Worker's speech-to-text
 * (Whisper on Workers AI, about 0.05 cents a minute, counted against the daily allowance).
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
    /** Chrome (desktop) recognises from a given microphone; others ignore it and use the default one. */
    start(track?: MediaStreamTrack): void;
    stop(): void;
    abort(): void;
}

type RecognitionConstructor = new () => Recognition;

export function recognitionConstructor(): RecognitionConstructor | null {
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
        bg: "bg-BG",
        cs: "cs-CZ",
        da: "da-DK",
        el: "el-GR",
        et: "et-EE",
        fi: "fi-FI",
        hr: "hr-HR",
        hu: "hu-HU",
        id: "id-ID",
        lt: "lt-LT",
        lv: "lv-LV",
        mt: "mt-MT",
        ro: "ro-RO",
        sk: "sk-SK",
        sl: "sl-SI",
        sv: "sv-SE",
        vi: "vi-VN",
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
    /** What is being recorded. */
    stream: MediaStream;
}

/** Record from the microphone, for the Worker's speech-to-text. Rejects when access is refused. */
export async function startRecording(onAutoStop: () => void, monitor = false): Promise<Recording> {
    const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
            echoCancellation: monitor ? ("all" as unknown as boolean) : true,
            noiseSuppression: true,
            autoGainControl: true,
        },
    });
    const release = () => stream.getTracks().forEach(track => track.stop());
    const type = ["audio/webm;codecs=opus", "audio/ogg;codecs=opus", "audio/mp4"].find(
        candidate => typeof MediaRecorder.isTypeSupported !== "function" || MediaRecorder.isTypeSupported(candidate),
    );
    let recorder: MediaRecorder;
    try {
        recorder = new MediaRecorder(stream, type ? { mimeType: type, audioBitsPerSecond: 32_000 } : undefined);
        recorder.start();
    } catch (error) {
        release();
        throw error;
    }
    const chunks: Blob[] = [];
    recorder.ondataavailable = event => {
        if (event.data.size > 0) chunks.push(event.data);
    };
    const timer = window.setTimeout(onAutoStop, MAX_RECORDING_MS);
    return {
        stream,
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
                recorder.onerror = () => {
                    release();
                    resolve(null);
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
