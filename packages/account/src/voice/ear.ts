"use client";

import {
    canRecognizeSpeech,
    canRecord,
    disableNativeRecognition,
    RECOGNITION_FALLBACK_ERRORS,
    recognitionConstructor,
    speechLocale,
    startRecording,
    type Recording,
} from "../speech";
import { afterWords, isInterruption, isOnlyWait, pauseAfter, withoutEcho, wordsOf } from "./turns";

/**
 * The tutor's ear in a conversation: it notices when the learner is done, and, where the browser allows it,
 * also when they start talking while the tutor still speaks.
 *
 * That needs a microphone without the tutor's own voice in it. Chrome and Edge on a computer can take the
 * computer's own sound out (`echoCancellation: "all"`, since 141) and recognise speech from that very
 * microphone, so there it stays open for the whole conversation. Everywhere else (Safari, phones) it opens
 * for the learner's turn only and the tutor is interrupted with a tap. A browser without speech recognition
 * (Firefox) records the turn until it gets quiet and has the Worker write it down.
 */

export interface EarEvents {
    /** The learner's words of this turn so far. */
    onWords(text: string): void;
    /** They are done; the words may still take a moment (a recording being written down). */
    onDone(): void;
    /** What they said. The ear only watches for an interruption from here on. */
    onTurn(text: string): void;
    /** The learner speaks although it is the tutor's turn. Their words follow as in any turn. */
    onInterrupt(): void;
    /** Nobody said anything for a while; the microphone is off until the next `listen()`. */
    onQuiet(): void;
    /** It does not work: `not-allowed`, `audio-capture`, or a code of the Worker's answer. The microphone is off. */
    onError(code: string): void;
}

export interface EarOptions {
    language: string;
    /** 1 is a chat. More gives time to think before the turn counts as over. */
    patience(): number;
    /** The Worker's speech-to-text, where this account may use it. */
    transcribe:
        | ((audio: Blob, signal: AbortSignal) => Promise<{ ok: true; text: string } | { ok: false; code: string }>)
        | null;
    /** Turn-by-turn transcription can detect the language from each recording. */
    preferTranscription?: boolean;
    /** Local audio can be monitored for interruptions without uploading the tutor's turn. */
    local?: boolean;
}

export interface Ear {
    /** It is the learner's turn. */
    listen(): void;
    /** It is the tutor's turn. */
    watch(): void;
    /** The tutor says this now, so it may come back through the microphone. */
    said(sentence: string): void;
    /** The learner tapped: they are done. */
    finish(): void;
    /** The microphone goes off. `listen()` turns it on again. */
    close(): void;
    /** How loud the learner is, 0 to 1, or null when unknown. */
    level(): number | null;
}

/** How long an open microphone waits for a first word. */
const QUIET_MS = 30_000;
/** Words that begin this soon after the tutor stopped can still be its voice. */
const ECHO_MS = 700;
/** A recognition that ends this quickly, several times in a row, does not work. */
const BROKEN_MS = 400;

interface Brands {
    mobile: boolean;
    brands: { brand: string; version: string }[];
}

/** Can the learner simply talk while the tutor speaks? */
export function canHearWhileSpeaking(local = false): boolean {
    if (typeof navigator === "undefined" || (!local && !canRecognizeSpeech()) || !navigator.mediaDevices?.getUserMedia)
        return false;
    const agent = (navigator as Navigator & { userAgentData?: Brands }).userAgentData;
    const chromium = agent?.brands.find(({ brand }) => brand === "Chromium");
    return !!agent && !agent.mobile && Number(chromium?.version ?? 0) >= 141;
}

export const canHear = (transcribes: boolean): boolean => canRecognizeSpeech() || (transcribes && canRecord());

export function openEar(options: EarOptions, events: EarEvents): Ear {
    if (options.local || (options.preferTranscription && options.transcribe && canRecord()))
        return recordingEar(options, events);
    return canRecognizeSpeech() ? recognisingEar(options, events) : recordingEar(options, events);
}

/** A stretch of speech as the recognition reports it, corrected again and again until it is final. */
interface Stretch {
    text: string;
    final: boolean;
    /** Can it be the tutor's own voice? Likely while it speaks, still possible right after. */
    echo: "likely" | "possible" | "no";
    /** So many of its words belong to a turn that is over. */
    taken: number;
}

function recognisingEar(options: EarOptions, events: EarEvents): Ear {
    const open = canHearWhileSpeaking();
    let mode: "off" | "listen" | "watch" = "off";
    let fallback: Ear | null = null;
    let stretches: Stretch[] = [];
    /** Words of this turn from recognitions that have ended. */
    let before = "";
    let shown = "";
    let shownFinal = false;
    let said: string[] = [];
    let echoUntil = 0;
    let recognition: InstanceType<NonNullable<ReturnType<typeof recognitionConstructor>>> | null = null;
    let starting = false;
    let startedAt = 0;
    let broken = 0;
    let empty = 0;
    let stream: MediaStream | null = null;
    let analyser: AnalyserNode | null = null;
    let context: AudioContext | null = null;
    let timer = 0;

    const words = () => {
        const tutor = said.join(" ");
        const now = stretches.map(({ text, echo, taken }) => {
            const rest = afterWords(text, taken);
            return echo === "no" ? rest : withoutEcho(rest, tutor, echo === "likely");
        });
        return [before, ...now].filter(Boolean).join(" ");
    };
    const settled = () => stretches.every(({ final }) => final);
    /** Everything heard so far belongs to the past. */
    const forget = () => {
        before = "";
        shown = "";
        for (const stretch of stretches) stretch.taken = wordsOf(stretch.text).length;
    };
    const later = (task: () => void, delay: number) => {
        window.clearTimeout(timer);
        timer = window.setTimeout(task, delay);
    };
    const quiet = () => {
        off();
        events.onQuiet();
    };
    const turnOver = () => {
        const text = words();
        if (!text) return;
        forget();
        if (isOnlyWait(text)) {
            // "Wait a moment": then we wait.
            events.onWords("");
            later(quiet, QUIET_MS);
            if (!open) start();
            return;
        }
        watch();
        events.onDone();
        events.onTurn(text);
    };
    const update = () => {
        const text = words();
        if (mode === "watch") {
            // A last correction of what is already being answered is no interruption.
            const fresh = stretches.some(({ text: heard, taken }) => heard && !taken);
            const correction = !fresh && wordsOf(text).length < 2;
            if (correction || !isInterruption(text, settled())) return;
            mode = "listen";
            events.onInterrupt();
        }
        if (mode !== "listen") return;
        const final = settled();
        if (text === shown && final === shownFinal) return;
        if (text !== shown) events.onWords(text);
        shown = text;
        shownFinal = final;
        if (open && !text) later(quiet, QUIET_MS);
        else if (open) later(turnOver, pauseAfter(text, final, options.patience()));
        // Here the browser ends the turn; this is for the ones that forget to.
        else later(() => recognition?.stop(), 4000);
    };

    const failed = (code: string) => {
        const wasListening = mode === "listen";
        off();
        if (RECOGNITION_FALLBACK_ERRORS.has(code) || code === "broken") {
            if (code !== "language-not-supported") disableNativeRecognition();
            if (options.transcribe && canRecord()) {
                fallback = recordingEar(options, events);
                // Recording during a tutor answer would send the speaker audio for transcription.
                if (wasListening) fallback.listen();
                return;
            }
        }
        events.onError(code);
    };

    const start = () => {
        if (recognition || starting || mode === "off") return;
        if (open && !stream) {
            starting = true;
            void microphone().then(
                got => {
                    starting = false;
                    if (mode === "off") got.getTracks().forEach(track => track.stop());
                    else {
                        stream = got;
                        start();
                    }
                },
                (error: unknown) => {
                    starting = false;
                    if (mode === "off") return;
                    const missing = error instanceof Error && error.name === "NotFoundError";
                    failed(missing ? "audio-capture" : "not-allowed");
                },
            );
            return;
        }
        const Recognition = recognitionConstructor()!;
        const own = new Recognition();
        recognition = own;
        stretches = [];
        startedAt = Date.now();
        own.lang = speechLocale(options.language);
        own.continuous = open;
        own.interimResults = true;
        let error = "";
        own.onresult = event => {
            if (recognition !== own) return;
            broken = 0;
            for (let i = event.resultIndex; i < event.results.length; i += 1) {
                const result = event.results[i]!;
                const known = stretches[i];
                const echo = !open ? "no" : mode === "watch" ? "likely" : Date.now() < echoUntil ? "possible" : "no";
                stretches[i] = {
                    text: result[0].transcript.trim(),
                    final: result.isFinal,
                    echo: known?.echo ?? echo,
                    taken: known?.taken ?? 0,
                };
            }
            stretches = Array.from(stretches, stretch => stretch ?? { text: "", final: true, echo: "no", taken: 0 });
            update();
        };
        own.onerror = event => {
            error = event.error;
        };
        own.onend = () => {
            if (recognition !== own) return;
            recognition = null;
            const heard = words();
            stretches = [];
            if (error === "not-allowed" || error === "audio-capture" || RECOGNITION_FALLBACK_ERRORS.has(error)) {
                failed(error);
                return;
            }
            broken = !heard && Date.now() - startedAt < BROKEN_MS ? broken + 1 : 0;
            if (broken > 5) {
                failed("broken");
                return;
            }
            if (open) {
                // It stops by itself every now and then. The conversation goes on.
                if (mode === "listen") before = heard;
                window.setTimeout(start, 50);
                return;
            }
            if (mode !== "listen") return;
            before = heard;
            window.clearTimeout(timer);
            if (!heard) {
                empty += 1;
                if (empty > 1) quiet();
                else start();
            } else if (heard !== waitedFor && pauseAfter(heard, true) > 2000) {
                // "And then I …": they are looking for the word, so listen on once.
                waitedFor = heard;
                start();
            } else turnOver();
        };
        try {
            if (stream) own.start(stream.getAudioTracks()[0]!);
            else own.start();
        } catch {
            recognition = null;
            failed("broken");
        }
    };
    let waitedFor = "";

    const stop = () => {
        const own = recognition;
        recognition = null;
        try {
            own?.abort();
        } catch {
            // Already stopped.
        }
    };
    function off() {
        mode = "off";
        window.clearTimeout(timer);
        stop();
        stream?.getTracks().forEach(track => track.stop());
        stream = null;
        analyser = null;
        void context?.close().catch(() => undefined);
        context = null;
        forget();
    }
    function watch() {
        window.clearTimeout(timer);
        if (mode === "off" && !open) return;
        mode = "watch";
        if (open) start();
        else stop();
    }

    return {
        listen() {
            if (fallback) {
                fallback.listen();
                return;
            }
            if (mode === "watch" && open) {
                // Somebody who began to answer a moment too early is not asked to repeat it.
                before = "";
                for (const stretch of stretches) {
                    if (stretch.final) stretch.taken = wordsOf(stretch.text).length;
                    else if (stretch.echo === "likely") stretch.echo = "possible";
                }
                echoUntil = Date.now() + ECHO_MS;
            } else forget();
            shown = "";
            waitedFor = "";
            empty = 0;
            mode = "listen";
            start();
            if (open) {
                later(quiet, QUIET_MS);
                update();
            }
        },
        watch() {
            if (fallback) fallback.watch();
            else {
                forget();
                said = [];
                watch();
            }
        },
        said(sentence) {
            said = [...said.slice(-3), sentence];
        },
        finish() {
            if (fallback) fallback.finish();
            else if (mode !== "listen") return;
            else if (open) {
                if (words()) turnOver();
                else quiet();
            } else {
                // Nothing said, and done: no second try.
                empty += 1;
                waitedFor = words();
                recognition?.stop();
            }
        },
        close() {
            fallback?.close();
            off();
        },
        level() {
            if (fallback) return fallback.level();
            if (!stream || mode !== "listen") return null;
            if (!analyser) {
                context ??= new AudioContext();
                analyser = listenTo(context, stream);
            }
            return Math.min(loudness(analyser) * 8, 1);
        },
    };
}

/** A microphone that leaves out what the computer itself plays. */
function microphone(): Promise<MediaStream> {
    return navigator.mediaDevices.getUserMedia({
        audio: {
            // "all" is newer than the type definitions; a browser that does not know it reads it as `true`.
            echoCancellation: "all" as unknown as boolean,
            noiseSuppression: true,
            autoGainControl: true,
        },
    });
}

function listenTo(context: AudioContext, stream: MediaStream): AnalyserNode {
    const analyser = context.createAnalyser();
    analyser.fftSize = 1024;
    context.createMediaStreamSource(stream).connect(analyser);
    return analyser;
}

function loudness(analyser: AnalyserNode): number {
    const wave = new Float32Array(analyser.fftSize);
    analyser.getFloatTimeDomainData(wave);
    let sum = 0;
    for (const value of wave) sum += value * value;
    return Math.sqrt(sum / wave.length);
}

/* ---------- Recording ---------- */

const TICK_MS = 50;

/**
 * Tells from the loudness alone when somebody has spoken and stopped. Every room hums differently, so speech
 * is what stands out from the quietest it has been. Exported for tests.
 */
export function createSilenceWatch(patience: number) {
    let floor = 0.02;
    let spoken = 0;
    let silent = 0;
    let waited = 0;
    /** Takes the loudness every `TICK_MS`. */
    return (level: number): "waiting" | "speaking" | "done" | "nothing" => {
        // Down at once, up slowly: a pause shows the room, a long sentence does not become the room.
        floor = level < floor ? level : floor + (level - floor) * 0.002;
        const loud = level > Math.max(floor * 3, 0.01);
        waited += TICK_MS;
        if (loud) {
            spoken += TICK_MS;
            silent = 0;
        } else silent += TICK_MS;
        if (spoken < 200) {
            // A click or a cough is not a word.
            if (silent > 600) spoken = 0;
            return waited >= 15_000 ? "nothing" : "waiting";
        }
        return silent >= 1300 * patience ? "done" : "speaking";
    };
}

function recordingEar(options: EarOptions, events: EarEvents): Ear {
    let recording: Recording | null = null;
    let analyser: AnalyserNode | null = null;
    let context: AudioContext | null = null;
    let ticker = 0;
    let pending: AbortController | null = null;
    let watching = false;
    let echo = "";
    /** Goes up with every turn, so what belongs to an earlier one is dropped. */
    let turn = 0;

    const off = () => {
        turn += 1;
        pending?.abort();
        pending = null;
        window.clearInterval(ticker);
        analyser = null;
        void context?.close().catch(() => undefined);
        context = null;
        recording?.cancel();
        recording = null;
    };
    const finish = async () => {
        const active = recording;
        if (!active) return;
        recording = null;
        off();
        const own = turn;
        events.onDone();
        const audio = await active.stop();
        if (own !== turn) return;
        const controller = new AbortController();
        pending = controller;
        const result = audio ? await options.transcribe?.(audio, controller.signal) : null;
        if (own !== turn) return;
        pending = null;
        if (result && !result.ok) events.onError(result.code);
        else {
            const text = withoutEcho(result?.text.trim() ?? "", echo);
            if (!text || isOnlyWait(text) || (echo && !isInterruption(text, true))) events.onQuiet();
            else events.onTurn(text);
        }
    };
    const start = (monitor: boolean) => {
        off();
        watching = monitor;
        echo = "";
        const own = turn;
        const timedOut = () => {
            if (own !== turn) return;
            if (watching) off();
            else void finish();
        };
        void startRecording(timedOut, monitor).then(
            got => {
                if (own !== turn) {
                    got.cancel();
                    return;
                }
                recording = got;
                if (typeof AudioContext === "undefined") return;
                context = new AudioContext();
                void context.resume().catch(() => undefined);
                analyser = listenTo(context, got.stream);
                const silence = createSilenceWatch(options.patience());
                let sustained = 0;
                ticker = window.setInterval(() => {
                    if (!analyser || context?.state !== "running") return;
                    const level = loudness(analyser);
                    const heard = silence(level);
                    if (watching) {
                        // Keep the entire beginning of an interruption. Ignore a click and short room noise.
                        sustained = level >= 0.025 && heard === "speaking" ? sustained + TICK_MS : 0;
                        if (sustained >= 250) {
                            watching = false;
                            events.onInterrupt();
                        }
                        return;
                    }
                    if (heard === "done") void finish();
                    else if (heard === "nothing") {
                        off();
                        events.onQuiet();
                    }
                }, TICK_MS);
            },
            (error: unknown) => {
                if (own !== turn || watching) return;
                events.onError(
                    error instanceof Error && error.name === "NotFoundError" ? "audio-capture" : "not-allowed",
                );
            },
        );
    };
    return {
        listen: () => start(false),
        watch: () => (options.local && canHearWhileSpeaking(true) ? start(true) : off()),
        said: sentence => {
            if (watching) echo = (echo + " " + sentence).slice(-600);
        },
        finish: () => void finish(),
        close: off,
        level: () => (analyser ? Math.min(loudness(analyser) * 8, 1) : null),
    };
}
