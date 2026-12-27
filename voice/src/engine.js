// The voice itself: a worker that turns text into sound with Supertonic 3 on ONNX Runtime Web.
//
// How the model is run (four networks, one after the other):
//   duration   how long will this text take to say?
//   encoder    the text as numbers, coloured by the chosen voice
//   estimator  starts from noise and removes a bit of it per step; more steps, cleaner speech
//   vocoder    turns the result into a wave at 44.1 kHz
//
// One request is worked on at a time, in the order they came. Between two steps the worker looks at its
// messages, so "cancel" stops a sentence half way instead of after it.

/* global ort, devMasteryWatermark */
// watermark.js: every sentence is marked as machine made before it leaves this worker.
importScripts("runtime/ort.wasm.min.js", "watermark.js");

const SAMPLE_RATE = 44100;
/** One frame of the estimator is this many samples of sound, and this many numbers. */
const FRAME_SAMPLES = 3072;
const FRAME_NUMBERS = 144;
/** voice.bin: a 48 byte header, then ten voices for the encoder and estimator, then ten for the duration. */
const VOICES = 10;
const VOICE_HEADER_BYTES = 48;
const STYLE_SHAPE = [1, 50, 256];
const STYLE_NUMBERS = 50 * 256;
const DURATION_SHAPE = [1, 8, 16];
const DURATION_NUMBERS = 8 * 16;

let networks = null;
let characters = null;
let voices = null;
/** The app's requests with an id up to this one are no longer wanted. */
let cancelledUpTo = 0;
const unwanted = id => typeof id === "number" && id <= cancelledUpTo;
let queue = Promise.resolve();

const breath = () =>
    new Promise(resolve => {
        const channel = new MessageChannel();
        channel.port1.onmessage = () => {
            channel.port1.close();
            resolve();
        };
        channel.port2.postMessage(null);
    });

async function open({ files, threads }) {
    ort.env.wasm.numThreads = threads;
    ort.env.wasm.wasmPaths = new URL("runtime/", self.location.href).href;
    ort.env.wasm.wasmBinary = files.wasm;
    const options = {
        executionProviders: ["wasm"],
        graphOptimizationLevel: "all",
        // The 8-bit weights are unpacked once when loading: about a tenth faster per sentence.
        extra: { session: { disable_quant_qdq: "1" } },
    };
    const loaded = {};
    for (const name of ["duration", "encoder", "estimator", "vocoder"]) {
        loaded[name] = await ort.InferenceSession.create(new Uint8Array(files[name]), options);
        files[name] = null;
    }
    characters = new Int32Array(files.characters);
    voices = new Float32Array(files.voices, VOICE_HEADER_BYTES);
    networks = loaded;
}

/** Normally distributed noise (Box-Muller), what every sentence starts from. */
function noise(length) {
    const out = new Float32Array(length);
    for (let i = 0; i < length; i += 2) {
        const radius = Math.sqrt(-2 * Math.log(Math.random() || 1e-9));
        const angle = 2 * Math.PI * Math.random();
        out[i] = radius * Math.cos(angle);
        if (i + 1 < length) out[i + 1] = radius * Math.sin(angle);
    }
    return out;
}

/** The text the way the model was trained to read it: plain characters and a full stop at the end. */
function readable(text) {
    let clean = text
        .normalize("NFKD")
        .replace(/[\u{1F000}-\u{1FAFF}\u{2600}-\u{27BF}\u{FE0F}\u{200D}]/gu, "")
        .replace(/[–—‑]/g, "-")
        .replace(/[“”„«»]/g, '"')
        .replace(/[‘’‚´`]/g, "'")
        .replace(/[_[\]|/\\#→←~^<>{}]/g, " ")
        .replace(/@/g, " at ")
        .replace(/\s+/g, " ")
        .replace(/ ([,.!?;:])/g, "$1")
        .trim();
    if (clean && !/[.!?;:,'")\]}…。]$/.test(clean)) clean += ".";
    return clean;
}

async function say({ id, text, language, voice, speed, steps }) {
    const clean = readable(text);
    const ids = [...`<${language}>${clean}</${language}>`]
        .map(character => characters[character.codePointAt(0)] ?? -1)
        .filter(index => index >= 0);
    if (!clean || !ids.length) return { samples: new Float32Array(0), seconds: 0, timing: null };

    const tensor = (data, shape) => new ort.Tensor("float32", data, shape);
    const which = Math.min(Math.max(voice, 0), VOICES - 1);
    const style = tensor(voices.slice(which * STYLE_NUMBERS, (which + 1) * STYLE_NUMBERS), STYLE_SHAPE);
    const durationsAt = VOICES * STYLE_NUMBERS + which * DURATION_NUMBERS;
    const durationStyle = tensor(voices.slice(durationsAt, durationsAt + DURATION_NUMBERS), DURATION_SHAPE);
    const text_ids = new ort.Tensor("int64", BigInt64Array.from(ids, BigInt), [1, ids.length]);
    const text_mask = tensor(new Float32Array(ids.length).fill(1), [1, 1, ids.length]);

    const started = performance.now();
    const { duration } = await networks.duration.run({ text_ids, style_dp: durationStyle, text_mask });
    const seconds = duration.data[0] / speed;
    const { text_emb } = await networks.encoder.run({ text_ids, style_ttl: style, text_mask });

    const frames = Math.max(Math.ceil((seconds * SAMPLE_RATE) / FRAME_SAMPLES), 1);
    const latent_mask = tensor(new Float32Array(frames).fill(1), [1, 1, frames]);
    const total_step = tensor(Float32Array.of(steps), [1]);
    let latent = noise(FRAME_NUMBERS * frames);
    const estimating = performance.now();
    for (let step = 0; step < steps; step += 1) {
        const result = await networks.estimator.run({
            noisy_latent: tensor(latent, [1, FRAME_NUMBERS, frames]),
            text_emb,
            style_ttl: style,
            text_mask,
            latent_mask,
            current_step: tensor(Float32Array.of(step), [1]),
            total_step,
        });
        latent = result.denoised_latent.data;
        await breath();
        if (unwanted(id)) return null;
    }
    const estimated = performance.now();
    const { wav_tts } = await networks.vocoder.run({ latent: tensor(latent, [1, FRAME_NUMBERS, frames]) });
    const ended = performance.now();
    return {
        samples: devMasteryWatermark.mark(wav_tts.data.slice(0, Math.floor(seconds * SAMPLE_RATE))),
        seconds,
        // How long one second of sound took: once for all, and for every step.
        timing: {
            fixed: (estimating - started + (ended - estimated)) / 1000 / seconds,
            step: (estimated - estimating) / 1000 / steps / seconds,
        },
    };
}

self.onmessage = event => {
    const message = event.data;
    if (message.type === "cancel") {
        cancelledUpTo = Math.max(cancelledUpTo, message.upTo);
        return;
    }
    queue = queue.then(async () => {
        try {
            if (message.type === "open") {
                await open(message);
                self.postMessage({ type: "opened" });
                return;
            }
            // Lets a cancel that is already waiting be read before any work starts.
            await breath();
            const result = unwanted(message.id) ? null : await say(message);
            if (!result) {
                self.postMessage({ type: "cancelled", id: message.id });
                return;
            }
            self.postMessage({ type: "said", id: message.id, sampleRate: SAMPLE_RATE, ...result }, [
                result.samples.buffer,
            ]);
        } catch (error) {
            self.postMessage({ type: "failed", id: message.id ?? null, error: String(error) });
        }
    });
};
