"use client";

import { useSyncExternalStore } from "react";

import { baseLanguage } from "./languages";

/**
 * The natural voice: a speech model that runs in this browser. It lives in a page of its own, embedded
 * invisibly (`voice/` at the top of the repository says why), and this is the app's side of the messages.
 *
 * The frame is only created where the voice is wanted or offered (a small page); the model (160 MB) is only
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

let state: NaturalVoiceState = { phase: "unknown" };
const listeners = new Set<() => void>();
let frame: Promise<HTMLIFrameElement> | null = null;
let requests = 0;
const open = new Map<
    number,
    { resolve(answer: Answer): void; reject(error: Error): void; onProgress?(a: Answer): void }
>();
let lastSaid = 0;

function setState(next: NaturalVoiceState): void {
    state = next;
    for (const listener of listeners) listener();
}

export const naturalVoiceState = (): NaturalVoiceState => state;

export function useNaturalVoiceState(): NaturalVoiceState {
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
        open.set(request, { resolve, reject, onProgress });
        post(element, { ...message, request });
    });
}

function post(element: HTMLIFrameElement, message: Record<string, unknown>): void {
    const { origin } = new URL(VOICE_URL, window.location.href);
    element.contentWindow?.postMessage({ ...message, devMasteryVoice: PROTOCOL }, origin);
}

const KNOWN_ERRORS: ReadonlySet<string> = new Set(["network", "damaged", "space", "slow", "engine", "unreachable"]);
const errorOf = (error: unknown): NaturalVoiceError => {
    const code = error instanceof Error ? error.message : "";
    return KNOWN_ERRORS.has(code) ? (code as NaturalVoiceError) : "engine";
};

function applyState(answer: Answer): void {
    const bytes = answer.bytes ?? 0;
    if (!answer.supported) setState({ phase: "unsupported" });
    else setState(answer.installed ? { phase: "installed", bytes } : { phase: "absent", bytes });
}

/** Find out whether the voice can run here and is downloaded. Answers at once when that is known. */
export async function checkNaturalVoice(): Promise<NaturalVoiceState> {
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
export async function installNaturalVoice(): Promise<NaturalVoiceState> {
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
export function startNaturalVoice(): Promise<NaturalVoiceState> {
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
export async function sayNaturally(text: string, language: string, voice: number, speed: number): Promise<SpokenAudio> {
    const id = ++lastSaid;
    const answer = await ask({ type: "say", id, text, language: baseLanguage(language), voice, speed });
    if (!answer.samples || !answer.sampleRate) throw new Error("engine");
    return { samples: answer.samples, sampleRate: answer.sampleRate };
}

/** Everything asked for so far is no longer wanted. */
export function cancelNaturalVoice(): void {
    const upTo = lastSaid;
    if (upTo) frame?.then(element => post(element, { type: "cancel", upTo })).catch(() => undefined);
}

/** Delete the model from this browser. */
export async function removeNaturalVoice(): Promise<void> {
    try {
        applyState(await ask({ type: "remove" }));
    } catch (error) {
        setState({ phase: "failed", error: errorOf(error) });
    }
}
