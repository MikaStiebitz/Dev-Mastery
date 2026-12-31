import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { canHearWhileSpeaking, createSilenceWatch, openEar, type Ear } from "../src/voice/ear";
import { afterWords, isInterruption, isOnlyWait, pauseAfter, withoutEcho } from "../src/voice/turns";

/** Turn taking in a conversation by voice: when the learner is done, and when they interrupt. */

describe("the words", () => {
    const said = "Ein Branch ist ein Zeiger auf einen Commit. Er wandert mit jedem neuen Commit weiter.";

    it("tells the tutor's own voice from the learner's", () => {
        expect(withoutEcho("ein Zeiger auf einen Commit", said)).toBe("");
        // Misheard here and there, it is still an echo.
        expect(withoutEcho("er wandert mit jedem neuen Komet weiter", said)).toBe("");
        expect(withoutEcho("ein Zeiger auf einen Commit nein warte mal", said)).toBe("nein warte mal");
        expect(withoutEcho("Was ist ein Zeiger?", said)).toBe("Was ist ein Zeiger?");
        expect(withoutEcho("ein Zeiger", said)).toBe("");
        expect(withoutEcho("ein Zeiger", said, false)).toBe("ein Zeiger");
    });

    it("knows an interruption from an aha", () => {
        for (const text of ["ja genau", "mhm", "okay", "d'accord", "네"])
            expect(isInterruption(text, true)).toBe(false);
        for (const text of [
            "stopp",
            "warte mal",
            "un momento",
            "vänta",
            "περίμενε",
            "počkej",
            "待って",
            "was heißt das",
        ])
            expect(isInterruption(text, false)).toBe(true);
        expect(isInterruption("warum", false)).toBe(false);
        expect(isInterruption("warum", true)).toBe(true);
        expect(isOnlyWait("warte mal kurz")).toBe(true);
        expect(isOnlyWait("warte was ist ein branch")).toBe(false);
    });

    it("gives somebody who is looking for a word more time", () => {
        expect(pauseAfter("ich wollte wissen ob", true)).toBeGreaterThan(2000);
        expect(pauseAfter("was macht git rebase", true)).toBeLessThan(1000);
        expect(pauseAfter("was macht git rebase", true, 1.6)).toBeGreaterThan(1000);
    });

    it("counts words also where there are no spaces", () => {
        expect(afterWords("Was ist, bitte, ein Branch?", 3)).toBe("ein Branch?");
        expect(afterWords("分支是什么", 2)).toBe("是什么");
    });
});

describe("an open microphone (Chrome and Edge on a computer)", () => {
    class Recognition {
        static all: Recognition[] = [];
        continuous = false;
        track: unknown;
        onresult?: (event: unknown) => void;
        onend?: () => void;
        onerror?: (event: { error: string }) => void;
        results: { isFinal: boolean; 0: { transcript: string } }[] = [];
        start(track: unknown) {
            this.track = track;
            Recognition.all.push(this);
        }
        stop() {}
        abort() {}
        hear(transcript: string, isFinal = false, index = this.results.length) {
            this.results[index] = { isFinal, 0: { transcript } };
            this.onresult?.({ resultIndex: index, results: this.results });
        }
        static get last() {
            return Recognition.all.at(-1)!;
        }
    }
    const track = { stop: vi.fn() };
    const getUserMedia = vi.fn();
    let log: string[];
    let ear: Ear;

    const open = async () => {
        ear = openEar(
            { language: "de", patience: () => 1, transcribe: null },
            {
                onWords: text => log.push(`words:${text}`),
                onDone: () => log.push("done"),
                onTurn: text => log.push(`turn:${text}`),
                onInterrupt: () => log.push("interrupt"),
                onQuiet: () => log.push("quiet"),
                onError: code => log.push(`error:${code}`),
            },
        );
        ear.listen();
        await vi.advanceTimersByTimeAsync(0);
    };
    const turns = () => log.filter(entry => !entry.startsWith("words:"));

    beforeEach(() => {
        vi.useFakeTimers();
        log = [];
        Recognition.all = [];
        track.stop.mockClear();
        getUserMedia.mockReset().mockResolvedValue({ getTracks: () => [track], getAudioTracks: () => [track] });
        vi.stubGlobal("SpeechRecognition", Recognition);
        Object.assign(navigator, {
            userAgentData: { mobile: false, brands: [{ brand: "Chromium", version: "148" }] },
            mediaDevices: { getUserMedia },
        });
    });
    afterEach(() => {
        ear.close();
        vi.useRealTimers();
        vi.unstubAllGlobals();
        Object.assign(navigator, { userAgentData: undefined, mediaDevices: undefined });
    });

    it("waits for the end of the thought, not for the first pause", async () => {
        await open();
        expect(canHearWhileSpeaking()).toBe(true);
        expect(getUserMedia.mock.calls[0]![0].audio.echoCancellation).toBe("all");
        expect(Recognition.last).toMatchObject({ continuous: true, track });
        Recognition.last.hear("ich wollte fragen ob", true);
        await vi.advanceTimersByTimeAsync(1500);
        expect(turns()).toEqual([]);
        Recognition.last.hear("rebase gefährlich ist", true);
        await vi.advanceTimersByTimeAsync(1000);
        expect(turns()).toEqual(["done", "turn:ich wollte fragen ob rebase gefährlich ist"]);
    });

    it("updates end-of-turn timing when an unchanged transcript becomes final", async () => {
        await open();
        Recognition.last.hear("was ist ein branch", false);
        await vi.advanceTimersByTimeAsync(100);
        Recognition.last.hear("was ist ein branch", true, 0);
        await vi.advanceTimersByTimeAsync(750);
        expect(turns()).toEqual(["done", "turn:was ist ein branch"]);
    });

    it("hears an interruption with its first words, but neither an aha nor the tutor", async () => {
        await open();
        Recognition.last.hear("was ist ein branch", true);
        await vi.advanceTimersByTimeAsync(1000);
        ear.watch();
        log = [];
        ear.said("Ein Branch ist ein Zeiger auf einen Commit.");
        Recognition.last.hear("ein Zeiger auf einen Commit", true);
        Recognition.last.hear("okay", true);
        expect(log).toEqual([]);
        Recognition.last.hear("und was", false);
        Recognition.last.hear("und was ist HEAD", true, 3);
        await vi.advanceTimersByTimeAsync(1000);
        expect(turns()).toEqual(["interrupt", "done", "turn:okay und was ist HEAD"]);
    });

    it("falls silent on a stop, and waits for the question", async () => {
        await open();
        Recognition.last.hear("erklär mir rebase", true);
        await vi.advanceTimersByTimeAsync(1000);
        ear.watch();
        log = [];
        Recognition.last.hear("stopp", true);
        await vi.advanceTimersByTimeAsync(3000);
        expect(turns()).toEqual(["interrupt"]);
        Recognition.last.hear("einfacher bitte", true);
        await vi.advanceTimersByTimeAsync(1000);
        expect(turns()).toEqual(["interrupt", "done", "turn:einfacher bitte"]);
    });

    it("does not take a late correction of the question for an interruption", async () => {
        await open();
        Recognition.last.hear("was ist ein branch", false);
        await vi.advanceTimersByTimeAsync(1400);
        ear.watch();
        log = [];
        Recognition.last.hear("was ist denn ein branch", true, 0);
        expect(log).toEqual([]);
    });

    it("takes a short answer in the tutor's words that comes right away", async () => {
        await open();
        ear.watch();
        ear.said("Ist ein Branch ein Zeiger oder eine Kopie?");
        ear.listen();
        Recognition.last.hear("ein Zeiger", true);
        await vi.advanceTimersByTimeAsync(1000);
        expect(turns()).toEqual(["done", "turn:ein Zeiger"]);
    });

    it("survives the recognition ending in the middle, and gives up when nobody talks", async () => {
        await open();
        Recognition.last.hear("was ist", false);
        Recognition.last.onend!();
        await vi.advanceTimersByTimeAsync(60);
        expect(Recognition.all).toHaveLength(2);
        Recognition.last.hear("ein tag", true);
        await vi.advanceTimersByTimeAsync(1000);
        expect(turns()).toEqual(["done", "turn:was ist ein tag"]);
        ear.listen();
        await vi.advanceTimersByTimeAsync(31_000);
        expect(turns().at(-1)).toBe("quiet");
        expect(track.stop).toHaveBeenCalled();
    });

    it("monitors locally during playback and preserves the beginning of a sustained interruption", async () => {
        let volume = 0.001;
        vi.stubGlobal(
            "AudioContext",
            class {
                state = "running";
                createMediaStreamSource() {
                    return { connect: vi.fn() };
                }
                createAnalyser() {
                    return { getFloatTimeDomainData: (array: Float32Array) => array.fill(volume) };
                }
                async resume() {}
                async close() {}
            },
        );
        vi.stubGlobal(
            "MediaRecorder",
            class {
                state = "recording";
                ondataavailable?: (event: { data: Blob }) => void;
                onstop?: () => void;
                start() {}
                stop() {
                    this.ondataavailable?.({ data: new Blob(["voice"]) });
                    this.onstop?.();
                }
            },
        );
        const transcribe = vi.fn(async () => ({ ok: true as const, text: "Ein Branch ist ein Zeiger. Was ist HEAD?" }));
        ear = openEar(
            { language: "de", local: true, preferTranscription: true, patience: () => 1, transcribe },
            {
                onWords: vi.fn(),
                onDone: () => log.push("done"),
                onTurn: text => log.push(text),
                onInterrupt: () => log.push("interrupt"),
                onQuiet: vi.fn(),
                onError: vi.fn(),
            },
        );
        ear.watch();
        ear.said("Ein Branch ist ein Zeiger.");
        await vi.advanceTimersByTimeAsync(500);
        expect(getUserMedia.mock.calls[0]![0].audio.echoCancellation).toBe("all");
        expect(Recognition.all).toHaveLength(0);
        volume = 0.1;
        await vi.advanceTimersByTimeAsync(100);
        expect(log).toEqual([]);
        await vi.advanceTimersByTimeAsync(550);
        expect(log).toEqual(["interrupt"]);
        volume = 0;
        await vi.advanceTimersByTimeAsync(1400);
        expect(log).toEqual(["interrupt", "done", "Was ist HEAD?"]);
        expect(transcribe).toHaveBeenCalledTimes(1);
        expect(track.stop).toHaveBeenCalled();
    });

    it("says when the microphone is not allowed", async () => {
        getUserMedia.mockRejectedValue(new DOMException("no", "NotAllowedError"));
        await open();
        expect(log).toEqual(["error:not-allowed"]);
    });
});

describe("a recording", () => {
    const run = (levels: [level: number, ms: number][]) => {
        const watch = createSilenceWatch(1);
        let time = 0;
        for (const [level, ms] of levels)
            for (let passed = 0; passed < ms; passed += 50) {
                time += 50;
                const state = watch(level * (0.8 + 0.4 * ((time / 50) % 2)));
                if (state === "done" || state === "nothing") return [state, time] as const;
            }
        return ["open", time] as const;
    };

    it("ends when the learner has spoken and it got quiet, in a noisy room as well", () => {
        const talk = (room: number, voice: number) =>
            run([
                [room, 1000],
                [voice, 1500],
                [room, 600],
                [voice, 1000],
                [room, 3000],
            ]);
        expect(talk(0.002, 0.08)).toEqual(["done", 5400]);
        expect(talk(0.012, 0.1)).toEqual(["done", 5400]);
        expect(run([[0.004, 20_000]])[0]).toBe("nothing");
    });
});
