import { afterEach, describe, expect, it, vi } from "vitest";

import {
    canRecognizeSpeech,
    disableNativeRecognition,
    speak,
    speechChunks,
    startDictation,
    stopSpeaking,
    type DictationHandlers,
} from "../src/speech";

type Listener = ((event?: unknown) => void) | null;

class FakeRecognition {
    static last: FakeRecognition | null = null;
    lang = "";
    continuous = true;
    interimResults = false;
    onresult: Listener = null;
    onerror: Listener = null;
    onend: Listener = null;
    constructor() {
        FakeRecognition.last = this;
    }
    start() {}
    stop() {
        this.onend?.();
    }
    abort() {}
}

const result = (transcript: string, isFinal: boolean) => Object.assign([{ transcript }], { isFinal });

function handlers() {
    const calls: string[] = [];
    const h: DictationHandlers = {
        onInterim: text => calls.push(`interim:${text}`),
        onFinal: text => calls.push(`final:${text}`),
        onEnd: () => calls.push("end"),
        onError: code => calls.push(`error:${code}`),
    };
    return { calls, h };
}

afterEach(() => {
    delete (window as unknown as Record<string, unknown>).webkitSpeechRecognition;
    delete (window as unknown as Record<string, unknown>).speechSynthesis;
    vi.useRealTimers();
});

describe("dictation", () => {
    it("keeps the last words when the browser ends without a final result (Safari)", () => {
        (window as unknown as Record<string, unknown>).webkitSpeechRecognition = FakeRecognition;
        const { calls, h } = handlers();
        startDictation("de", h);
        const rec = FakeRecognition.last!;
        expect(rec.lang).toBe("de-DE");
        rec.onresult?.({ resultIndex: 0, results: [result("wie geht", false)] });
        rec.onresult?.({ resultIndex: 0, results: [result("wie geht rebase", false)] });
        rec.onend?.();
        expect(calls).toEqual(["interim:wie geht", "interim:wie geht rebase", "final:wie geht rebase", "end"]);
    });

    it("does not repeat words that already came as final", () => {
        (window as unknown as Record<string, unknown>).webkitSpeechRecognition = FakeRecognition;
        const { calls, h } = handlers();
        startDictation("en", h);
        const rec = FakeRecognition.last!;
        rec.onresult?.({ resultIndex: 0, results: [result("undo a commit", false)] });
        rec.onresult?.({ resultIndex: 0, results: [result("undo a commit", true)] });
        rec.onend?.();
        expect(calls).toEqual(["interim:undo a commit", "final:undo a commit", "end"]);
    });

    it("stops offering the browser's recognition once it proved broken", () => {
        (window as unknown as Record<string, unknown>).webkitSpeechRecognition = FakeRecognition;
        expect(canRecognizeSpeech()).toBe(true);
        disableNativeRecognition();
        expect(canRecognizeSpeech()).toBe(false);
    });
});

describe("speaking", () => {
    it("cuts long answers into short pieces at sentence ends", () => {
        const sentence = "This is a sentence that is about sixty characters long, roughly. ";
        const parts = speechChunks(sentence.repeat(8));
        expect(parts.length).toBeGreaterThan(2);
        for (const part of parts) expect(part.length).toBeLessThanOrEqual(180);
        expect(parts.join(" ")).toBe(sentence.repeat(8).trim());
        const long = speechChunks("word ".repeat(100));
        for (const part of long) expect(part.length).toBeLessThanOrEqual(180);
        expect(long.join(" ").split(" ").length).toBe(100);
        expect(speechChunks("")).toEqual([]);
    });

    function fakeSynth() {
        const spoken: Array<{ text: string; onend: Listener; onerror: Listener }> = [];
        const synth = {
            speaking: false,
            pending: false,
            getVoices: () => [],
            resume: () => {},
            cancel: () => {
                const queued = spoken.splice(0);
                for (const u of queued) u.onerror?.({ error: "interrupted" });
            },
            speak: (u: { text: string; onend: Listener; onerror: Listener }) => spoken.push(u),
        };
        (window as unknown as Record<string, unknown>).speechSynthesis = synth;
        (globalThis as unknown as Record<string, unknown>).SpeechSynthesisUtterance = class {
            lang = "";
            voice = null;
            volume = 1;
            onend: Listener = null;
            onerror: Listener = null;
            constructor(public text: string) {}
        };
        return spoken;
    }

    it("reports finished only after the last piece was said", () => {
        const spoken = fakeSynth();
        const onEnd = vi.fn();
        speak("First sentence here. ".repeat(20), "de", onEnd);
        expect(spoken.length).toBeGreaterThan(1);
        const pieces = [...spoken];
        pieces.slice(0, -1).forEach(u => u.onend?.());
        expect(onEnd).not.toHaveBeenCalled();
        pieces.at(-1)!.onend?.();
        expect(onEnd).toHaveBeenCalledWith(true);
    });

    it("reports not finished when stopped, so voice chat does not start listening", () => {
        fakeSynth();
        const onEnd = vi.fn();
        speak("Hello there. How are you?", "en", onEnd);
        stopSpeaking();
        expect(onEnd).toHaveBeenCalledTimes(1);
        expect(onEnd).toHaveBeenCalledWith(false);
    });
});
