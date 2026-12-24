import { afterEach, describe, expect, it } from "vitest";

import { canRecognizeSpeech, disableNativeRecognition, startDictation, type DictationHandlers } from "../src/speech";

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
