"use client";

import { useSyncExternalStore } from "react";

import { baseLanguage } from "./languages";

/**
 * The natural voice: a speech model that runs in this browser. It lives in a page of its own, embedded
 * invisibly (`voice/` at the top of the repository says why), and this is the app's side of the messages.
 *
 * The frame is only created where the voice is wanted or offered (a small page); each model is only
 * downloaded when the learner says yes, and then kept. When anything goes wrong the browser's own voice takes over (`speaker.ts`).
 */

const VOICE_URL = process.env.NEXT_PUBLIC_VOICE_URL || "https://devmastery.org/voice/v1/";
const PROTOCOL = 1;
/** How long the embedded page may take to say hello before it counts as unreachable. */
const HELLO_MS = 10_000;

/** What Supertonic 3 speaks. Persian and Chinese are missing. */
const LANGUAGES: ReadonlySet<string> = new Set(
    "ar bg cs da de el en es et fi fr hi hr hu id it ja ko lt lv nl pl pt ro ru sk sl sv tr uk vi".split(" "),
);

/** The ten voices of the model, 0 to 9: five that sound female, five male. The names are ours. */
export const NATURAL_VOICES = ["Mira", "Lena", "Nora", "Ida", "Juna", "Jonas", "Emil", "Theo", "Linus", "Ben"] as const;

export type NaturalVoiceError = "network" | "damaged" | "space" | "slow" | "engine" | "unreachable";

export type NaturalVoiceState =
    /** Not asked yet. */
    | { phase: "unknown" }
    | { phase: "checking" }
    | { phase: "unsupported" }
    /** Can run here, but is not downloaded. */
    | { phase: "absent"; bytes: number }
    | { phase: "downloading"; loaded: number; bytes: number }
    /** Downloaded; starts when it is needed. */
    | { phase: "installed"; bytes: number }
    | { phase: "starting"; bytes: number }
    | { phase: "ready"; bytes: number }
    | { phase: "failed"; error: NaturalVoiceError };

export interface SpokenAudio {
    samples: Float32Array<ArrayBuffer>;
    sampleRate: number;
}

interface Answer extends Partial<SpokenAudio> {
    type: string;
    text?: string;
    model?: string;
    request?: number;
    error?: string;
    supported?: boolean;
    installed?: boolean;
    bytes?: number;
    loaded?: number;
    total?: number;
}

/** A computer that can probably do it: phones run out of memory, and weak laptops out of breath. */
export function naturalVoicePossible(): boolean {
    if (typeof window === "undefined" || typeof WebAssembly === "undefined" || !window.AudioContext) return false;
    const memory = (navigator as Navigator & { deviceMemory?: number }).deviceMemory;
    return (
        (window.matchMedia?.("(any-pointer: fine)").matches ?? false) &&
        !/Android|iPhone|iPad|Mobile/i.test(navigator.userAgent) &&
        (navigator.hardwareConcurrency ?? 2) >= 4 &&
        (memory === undefined || memory >= 4)
    );
}

export const naturalVoiceSpeaks = (language: string): boolean => LANGUAGES.has(baseLanguage(language));

const KNOWN_ERRORS: ReadonlySet<string> = new Set(["network", "damaged", "space", "slow", "engine", "unreachable"]);
const errorOf = (error: unknown): NaturalVoiceError => {
    const code = error instanceof Error ? error.message : "";
    return KNOWN_ERRORS.has(code) ? (code as NaturalVoiceError) : "engine";
};

/** Separate frames keep the recognizer responsive while a sentence is being generated. */
function localModel(model: "supertonic" | "kokoro" | "parakeet") {
    let state: NaturalVoiceState = { phase: "unknown" };
    const listeners = new Set<() => void>();
    let frame: Promise<HTMLIFrameElement> | null = null;
    let requests = 0;
    const open = new Map<
        number,
        { resolve(answer: Answer): void; reject(error: Error): void; onProgress?(a: Answer): void }
    >();
    let lastSaid = 0;
    let cancelled = 0;

    function setState(next: NaturalVoiceState): void {
        state = next;
        for (const listener of listeners) listener();
    }

    const naturalVoiceState = (): NaturalVoiceState => state;

    function useNaturalVoiceState(): NaturalVoiceState {
        return useSyncExternalStore(
            listener => {
                listeners.add(listener);
                return () => listeners.delete(listener);
            },
            naturalVoiceState,
            () => state,
        );
    }

    function connect(): Promise<HTMLIFrameElement> {
        frame ??= new Promise<HTMLIFrameElement>((resolve, reject) => {
            const url = new URL(VOICE_URL, window.location.href);
            const element = document.createElement("iframe");
            if (model !== "supertonic") url.searchParams.set("model", model);
            element.src = url.href;
            element.title = "";
            element.tabIndex = -1;
            element.setAttribute("aria-hidden", "true");
            element.setAttribute("allow", "cross-origin-isolated");
            // Not display: none, which lets browsers treat the frame as unimportant and slow its timers down.
            element.style.cssText =
                "position:fixed;width:1px;height:1px;inset-inline-start:0;top:0;opacity:0;border:0;pointer-events:none";
            const onMessage = (event: MessageEvent<Answer & { devMasteryVoice?: number }>) => {
                if (event.source !== element.contentWindow || event.origin !== url.origin) return;
                const answer = event.data;
                if (answer?.devMasteryVoice !== PROTOCOL) return;
                if (answer.type === "here") {
                    if ((answer.model ?? "supertonic") !== model) return;
                    window.clearTimeout(timer);
                    resolve(element);
                    return;
                }
                const request = open.get(answer.request ?? -1);
                if (!request) return;
                if (answer.type === "progress") {
                    request.onProgress?.(answer);
                    return;
                }
                open.delete(answer.request!);
                if (answer.type === "failed") request.reject(new Error(answer.error ?? "engine"));
                else request.resolve(answer);
            };
            const timer = window.setTimeout(() => {
                window.removeEventListener("message", onMessage);
                element.remove();
                frame = null;
                reject(new Error("unreachable"));
            }, HELLO_MS);
            window.addEventListener("message", onMessage);
            document.body.append(element);
        });
        return frame;
    }

    async function ask(message: Record<string, unknown>, onProgress?: (answer: Answer) => void): Promise<Answer> {
        const element = await connect();
        const request = ++requests;
        return new Promise((resolve, reject) => {
            const timeout = window.setTimeout(
                () => {
                    open.delete(request);
                    reject(new Error("unreachable"));
                },
                message.type === "install" ? 30 * 60_000 : 90_000,
            );
            open.set(request, {
                resolve(answer) {
                    window.clearTimeout(timeout);
                    resolve(answer);
                },
                reject(error) {
                    window.clearTimeout(timeout);
                    reject(error);
                },
                onProgress,
            });
            post(element, { ...message, request });
        });
    }

    function post(element: HTMLIFrameElement, message: Record<string, unknown>): void {
        const { origin } = new URL(VOICE_URL, window.location.href);
        element.contentWindow?.postMessage({ ...message, devMasteryVoice: PROTOCOL }, origin);
    }

    function applyState(answer: Answer): void {
        const bytes = answer.bytes ?? 0;
        if (!answer.supported) setState({ phase: "unsupported" });
        else setState(answer.installed ? { phase: "installed", bytes } : { phase: "absent", bytes });
    }

    /** Find out whether the voice can run here and is downloaded. Answers at once when that is known. */
    let checking: Promise<NaturalVoiceState> | null = null;
    function checkNaturalVoice(): Promise<NaturalVoiceState> {
        checking ??= check().finally(() => (checking = null));
        return checking;
    }
    async function check(): Promise<NaturalVoiceState> {
        if (state.phase !== "unknown" && state.phase !== "failed") return state;
        if (!naturalVoicePossible()) {
            setState({ phase: "unsupported" });
            return state;
        }
        setState({ phase: "checking" });
        try {
            applyState(await ask({ type: "state" }));
        } catch (error) {
            setState({ phase: "failed", error: errorOf(error) });
        }
        return state;
    }

    /** Download the model (and start it, which also finds out whether this computer is fast enough). */
    async function installNaturalVoice(): Promise<NaturalVoiceState> {
        const bytes = "bytes" in state ? state.bytes : 0;
        setState({ phase: "downloading", loaded: 0, bytes });
        try {
            const answer = await ask({ type: "install" }, progress =>
                setState({ phase: "downloading", loaded: progress.loaded ?? 0, bytes: progress.total ?? bytes }),
            );
            applyState(answer);
            return await startNaturalVoice();
        } catch (error) {
            setState({ phase: "failed", error: errorOf(error) });
        }
        return state;
    }

    let starting: Promise<NaturalVoiceState> | null = null;

    /** Load a downloaded model into memory. Takes a few seconds the first time on a page. */
    function startNaturalVoice(): Promise<NaturalVoiceState> {
        starting ??= (async () => {
            await checkNaturalVoice();
            if (state.phase !== "installed") return state;
            const { bytes } = state;
            setState({ phase: "starting", bytes });
            try {
                await ask({ type: "load" });
                setState({ phase: "ready", bytes });
            } catch (error) {
                setState({ phase: "failed", error: errorOf(error) });
            }
            return state;
        })().finally(() => (starting = null));
        return starting;
    }

    /** One sentence as sound. Rejects when it was cancelled or the voice failed. */
    async function sayNaturally(text: string, language: string, voice: number, speed: number): Promise<SpokenAudio> {
        const id = ++lastSaid;
        if ((await startNaturalVoice()).phase !== "ready") throw new Error("engine");
        if (id <= cancelled) throw new Error("cancelled");
        const answer = await ask({ type: "say", id, text, language: baseLanguage(language), voice, speed });
        if (!answer.samples || !answer.sampleRate) throw new Error("engine");
        return { samples: answer.samples, sampleRate: answer.sampleRate };
    }

    /** Everything asked for so far is no longer wanted. */
    function cancelNaturalVoice(): void {
        const upTo = lastSaid;
        cancelled = upTo;
        if (upTo) frame?.then(element => post(element, { type: "cancel", upTo })).catch(() => undefined);
    }

    /** Delete the model from this browser. */
    async function removeNaturalVoice(): Promise<void> {
        try {
            applyState(await ask({ type: "remove" }));
        } catch (error) {
            setState({ phase: "failed", error: errorOf(error) });
        }
    }

    async function recognize(samples: Float32Array, signal: AbortSignal) {
        if ((await startNaturalVoice()).phase !== "ready") throw new Error("engine");
        signal.throwIfAborted();
        const answer = await ask({ type: "transcribe", id: ++lastSaid, samples });
        signal.throwIfAborted();
        if (typeof answer.text !== "string") throw new Error("engine");
        return answer.text;
    }
    return {
        state: naturalVoiceState,
        useState: useNaturalVoiceState,
        check: checkNaturalVoice,
        install: installNaturalVoice,
        start: startNaturalVoice,
        remove: removeNaturalVoice,
        say: sayNaturally,
        cancel: cancelNaturalVoice,
        recognize,
    };
}

export const supertonic = localModel("supertonic");
export const kokoro = localModel("kokoro");
export const parakeet = localModel("parakeet");

export const kokoroSpeaks = (language: string) => ["en", "zh"].includes(baseLanguage(language));
export const kokoroVoices = (language: string) =>
    baseLanguage(language) === "zh" ? ["ZF 001", "ZF 002", "ZM 054"] : ["Maple", "Sol", "Vale"];

const PARAKEET_LANGUAGES = new Set(
    "bg hr cs da nl en et fi fr de el hu it lv lt mt pl pt ro sk sl es sv ru uk".split(" "),
);
export const parakeetUnderstands = (language: string) => PARAKEET_LANGUAGES.has(baseLanguage(language));

/**
 * 16 kHz mono. Leave 200 ms around speech and split long answers at pauses.
 * A local interruption may start many seconds into the tutor's turn.
 */
export function utterances(samples: Float32Array): Float32Array[] {
    const frame = 320; // 20 ms
    const chunks: Float32Array[] = [];
    let start = -1;
    let last = 0;
    let pause = 0;
    let peak = 0;
    const emit = (end: number) => {
        if (start < 0) return;
        const clip = samples.slice(start, end);
        // Parakeet can miss soft voices. Limit the gain to avoid amplifying room noise.
        const gain = Math.min(8, 0.7 / peak);
        if (gain > 1) for (let i = 0; i < clip.length; i++) clip[i] = clip[i]! * gain;
        chunks.push(clip);
        start = -1;
        peak = 0;
    };
    for (let i = 0; i < samples.length; i += frame) {
        let power = 0;
        for (let j = i; j < Math.min(i + frame, samples.length); j++) {
            const value = samples[j]!;
            power += value * value;
            peak = Math.max(peak, Math.abs(value));
        }
        if (power / frame > 0.004 ** 2) {
            if (start < 0) start = Math.max(0, i - 10 * frame);
            last = i + frame;
            pause = 0;
        } else if (start >= 0) {
            pause += frame;
            // Do not cut through a word or force a split when speech is continuous.
            if (pause >= 50 * frame || (last - start >= 12 * 16000 && pause >= 20 * frame)) emit(last + 10 * frame);
        }
    }
    emit(last + 10 * frame);
    return chunks;
}

/** Decode locally into 16 kHz mono. Never send recordings to another service after a local failure. */
export async function transcribeLocally(audio: Blob, signal: AbortSignal) {
    try {
        signal.throwIfAborted();
        const context = new OfflineAudioContext(1, 1, 16000);
        const buffer = await context.decodeAudioData(await audio.arrayBuffer());
        signal.throwIfAborted();
        const samples = buffer.getChannelData(0);
        if (buffer.numberOfChannels > 1) {
            for (let channel = 1; channel < buffer.numberOfChannels; channel++) {
                const other = buffer.getChannelData(channel);
                for (let i = 0; i < samples.length; i++) samples[i] = samples[i]! + other[i]!;
            }
            for (let i = 0; i < samples.length; i++) samples[i] = samples[i]! / buffer.numberOfChannels;
        }
        const words = [];
        for (const clip of utterances(samples)) {
            signal.throwIfAborted();
            words.push(await parakeet.recognize(clip, signal));
        }
        return { ok: true as const, text: words.join(" ").trim() };
    } catch {
        return { ok: false as const, code: "local_stt" };
    }
}
