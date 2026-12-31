"use client";

import { speechLocale } from "../speech";
import { canSpeak, pickBrowserVoice, primeBrowserVoice } from "./browserVoice";
import { baseLanguage, detectLanguage } from "./languages";
import { kokoro, kokoroSpeaks, naturalVoiceSpeaks, supertonic, type SpokenAudio } from "./naturalVoice";
import { voiceSettings } from "./settings";
import { SentenceCutter } from "./text";

/**
 * Reads an answer aloud while it is still being written: text goes in as it streams, whole sentences come
 * out as sound, each in the language it is written in. The natural voice speaks when it was chosen and works;
 * if it fails in the middle, the browser's voice says the rest.
 */

export interface SpeakerEvents {
    /** This sentence is being said now. */
    onSentence?(text: string): void;
    /** Everything was said (`true`), or it was stopped or could not be said (`false`). Once. */
    onEnd(finished: boolean): void;
}

export interface Speaker {
    push(text: string): void;
    /** The answer is complete; `onEnd` follows once the last sentence was said. */
    finish(): void;
    stop(): void;
    /** How loud it is right now, 0 to 1, or null when the browser does not say. */
    level(): number | null;
}

interface Sentence {
    text: string;
    language: string;
}

/** One way of saying sentences in order. `failed` hands over what was not said yet. */
interface Voice {
    say(sentence: Sentence): void;
    stop(): void;
    level(): number | null;
}

interface VoiceEvents {
    started(sentence: Sentence): void;
    /** Everything handed over so far was said. */
    idle(): void;
    failed(rest: Sentence[]): void;
}

/* ---------- The browser's voice ---------- */

function browserVoice(events: VoiceEvents): Voice {
    const synth = window.speechSynthesis;
    // Kept until said: Chrome forgets an utterance nobody holds on to and then never fires its end event.
    const waiting: { utterance: SpeechSynthesisUtterance; sentence: Sentence }[] = [];
    const busy = synth.speaking || synth.pending;
    let stopped = false;
    let ready = !busy;
    synth.cancel();

    const done = (utterance: SpeechSynthesisUtterance) => {
        if (stopped || waiting[0]?.utterance !== utterance) return;
        waiting.shift();
        if (!waiting.length) events.idle();
    };
    const start = (utterance: SpeechSynthesisUtterance) => {
        // Chrome can be left paused after a cancel; speaking then does nothing until resumed.
        synth.resume();
        synth.speak(utterance);
    };
    // Chrome drops an utterance queued in the same moment as a cancel of an earlier one.
    if (busy) {
        window.setTimeout(() => {
            ready = true;
            if (!stopped) for (const { utterance } of waiting) start(utterance);
        }, 80);
    }
    // And sometimes it goes quiet without an end event at all.
    let quiet = 0;
    const watch = window.setInterval(() => {
        quiet = ready && waiting.length && !synth.speaking && !synth.pending ? quiet + 1 : 0;
        if (quiet < 3) return;
        quiet = 0;
        done(waiting[0]!.utterance);
    }, 1000);

    return {
        say(sentence) {
            const { browserVoices, rate } = voiceSettings();
            const voice = pickBrowserVoice(sentence.language, browserVoices[baseLanguage(sentence.language)]);
            const utterance = new SpeechSynthesisUtterance(sentence.text);
            utterance.lang = voice?.lang ?? speechLocale(sentence.language);
            if (voice) utterance.voice = voice;
            utterance.rate = rate;
            utterance.onstart = () => !stopped && events.started(sentence);
            utterance.onend = () => done(utterance);
            utterance.onerror = event => {
                if (stopped) return;
                stopped = true;
                window.clearInterval(watch);
                if (event.error !== "interrupted" && event.error !== "canceled") synth.cancel();
                events.failed([]);
            };
            waiting.push({ utterance, sentence });
            if (ready) start(utterance);
        },
        stop() {
            stopped = true;
            window.clearInterval(watch);
            waiting.length = 0;
            synth.cancel();
        },
        level: () => null,
    };
}

/* ---------- The natural voice ---------- */

let audio: AudioContext | null = null;

function audioContext(): AudioContext | null {
    if (typeof window === "undefined" || !window.AudioContext) return null;
    audio ??= new AudioContext();
    return audio;
}

/** A short breath between two sentences, in seconds. */
const PAUSE = 0.16;
/** And after a comma, where a long first sentence was cut. */
const CLAUSE_PAUSE = 0.04;
/** Sentences being made while another one is said. */
const AHEAD = 2;

function naturalVoice(context: AudioContext, events: VoiceEvents): Voice {
    const analyser = context.createAnalyser();
    analyser.fftSize = 512;
    analyser.connect(context.destination);
    const wave = new Float32Array(analyser.fftSize);
    const queue: { sentence: Sentence; sound: Promise<SpokenAudio> | null }[] = [];
    let source: AudioBufferSourceNode | null = null;
    const audible = () => context.state === "running";
    let playing = false;
    let stopped = false;
    let pause = 0;

    const make = () => {
        const { naturalVoice: which, kokoroVoice, rate } = voiceSettings();
        for (const item of queue.slice(0, AHEAD)) {
            if (item.sound) continue;
            const { text, language } = item.sentence;
            const model = speechModel(language);
            item.sound = model
                ? model.say(
                      text,
                      language,
                      model === kokoro ? kokoroVoice : which,
                      model === kokoro ? rate : rate * 1.05,
                  )
                : Promise.reject(new Error("unsupported"));
            item.sound.catch(() => undefined);
        }
    };
    const next = async () => {
        if (playing || stopped) return;
        const item = queue[0];
        if (!item) {
            events.idle();
            return;
        }
        playing = true;
        make();
        try {
            const { samples, sampleRate } = await item.sound!;
            // A page nobody touched yet may not make sound; the browser's voice says so instead of hanging.
            if (!audible()) {
                await Promise.race([context.resume(), new Promise(resolve => setTimeout(resolve, 500))]);
                if (!audible()) throw new Error("blocked");
            }
            if (stopped) return;
            queue.shift();
            make();
            events.started(item.sentence);
            const buffer = context.createBuffer(1, Math.max(samples.length, 1), sampleRate);
            buffer.copyToChannel(samples, 0);
            source = context.createBufferSource();
            source.buffer = buffer;
            source.connect(analyser);
            source.onended = () => {
                playing = false;
                void next();
            };
            source.start(context.currentTime + pause);
            pause = /[,;:،–—]$/.test(item.sentence.text) ? CLAUSE_PAUSE : PAUSE;
        } catch {
            if (stopped) return;
            stopped = true;
            supertonic.cancel();
            kokoro.cancel();
            events.failed(queue.map(({ sentence }) => sentence));
        }
    };

    return {
        say(sentence) {
            queue.push({ sentence, sound: null });
            if (playing) make();
            else void next();
        },
        stop() {
            stopped = true;
            queue.length = 0;
            source?.stop();
            supertonic.cancel();
            kokoro.cancel();
        },
        level() {
            analyser.getFloatTimeDomainData(wave);
            let sum = 0;
            for (const value of wave) sum += value * value;
            return Math.min(Math.sqrt(sum / wave.length) * 4, 1);
        },
    };
}

/** Kokoro covers English and Mandarin. Use the installed multilingual voice for other languages. */
export function speechModel(language: string) {
    const { engine } = voiceSettings();
    if (engine === "browser") return null;
    const model =
        engine === "kokoro" && kokoroSpeaks(language) ? kokoro : naturalVoiceSpeaks(language) ? supertonic : null;
    if (!model || ["failed", "unsupported", "absent", "downloading"].includes(model.state().phase)) return null;
    return model;
}

/* ---------- Both together ---------- */

let active: Speaker | null = null;

/**
 * Start reading. Only one answer is read at a time, so this stops any other. Null when this browser cannot
 * speak at all. `language` is for text too short to tell. `eager` starts as soon as there is half a sentence, for
 * a conversation; only the natural voice needs it, which takes a moment for each piece.
 */
export function createSpeaker(
    language: string,
    events: SpeakerEvents,
    { eager = false }: { eager?: boolean } = {},
): Speaker | null {
    active?.stop();
    const context = voiceSettings().engine !== "browser" ? audioContext() : null;
    if (!canSpeak() && !context) return null;

    const cutter = new SentenceCutter(undefined, eager && !!speechModel(language));
    let spoken = language;
    let voice: Voice | null = null;
    let complete = false;
    let ended = false;
    let pending = 0;

    const end = (finished: boolean) => {
        if (ended) return;
        ended = true;
        if (active === speaker) active = null;
        events.onEnd(finished);
    };
    const voiceEvents: VoiceEvents = {
        started: sentence => events.onSentence?.(sentence.text),
        idle: () => {
            pending = 0;
            if (complete) end(true);
        },
        failed: rest => {
            voice = null;
            if (!rest.length || !canSpeak()) {
                end(false);
                return;
            }
            voice = browserVoice(voiceEvents);
            for (const sentence of rest) voice.say(sentence);
        },
    };
    const say = (sentences: string[]) => {
        for (const text of sentences) {
            spoken = detectLanguage(text, spoken);
            if (!voice) {
                if (context && speechModel(spoken)) voice = naturalVoice(context, voiceEvents);
                else if (canSpeak()) voice = browserVoice(voiceEvents);
                else {
                    end(false);
                    return;
                }
            }
            pending += 1;
            voice.say({ text, language: spoken });
        }
    };
    const speaker: Speaker = {
        push(text) {
            if (!ended && !complete) say(cutter.push(text));
        },
        finish() {
            if (ended || complete) return;
            const rest = cutter.finish();
            complete = true;
            say(rest);
            if (!pending) end(true);
        },
        stop() {
            if (ended) return;
            voice?.stop();
            end(false);
        },
        level: () => voice?.level() ?? null,
    };
    active = speaker;
    return speaker;
}

export function stopSpeaking(): void {
    active?.stop();
}

/** Call from a click or tap that may lead to speech, or Safari and Chrome keep the page quiet. */
export function primeSpeech(): void {
    if (voiceSettings().engine !== "browser") {
        void audioContext()
            ?.resume()
            .catch(() => undefined);
        void (voiceSettings().engine === "kokoro" ? kokoro : supertonic).start();
    }
    primeBrowserVoice();
}
