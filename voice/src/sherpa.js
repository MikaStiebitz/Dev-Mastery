// Each model gets its own worker, so listening never queues behind speech synthesis.
// The model files live in the worker's memory filesystem only while it is active.
importScripts("runtime/sherpa.js", "watermark.js");

let engine;
let cancelled = 0;
async function open({ model, files }) {
    const asr = model === "parakeet";
    importScripts(asr ? "runtime/sherpa-onnx-asr.js" : "runtime/sherpa-onnx-tts.js");
    const runtime = await Module({ wasmBinary: new Uint8Array(files.wasm) });
    delete files.wasm;
    const { FS } = runtime;
    if (asr) {
        // ONNX Runtime Web reads external tensor data from MountedFiles, independently of MEMFS.
        const weights = "encoder.int8.weights";
        runtime.MountedFiles = new Map([[weights, new Uint8Array(files[weights])]]);
    }
    for (const [name, data] of Object.entries(files)) {
        FS.writeFile(name, new Uint8Array(data), { canOwn: true });
    }
    if (asr) {
        FS.writeFile("ort.config", "SessionConfig.session.disable_prepacking=1\n");
        engine = new OfflineRecognizer(
            {
                modelConfig: {
                    transducer: {
                        encoder: "encoder.int8.onnx",
                        decoder: "decoder.int8.onnx",
                        joiner: "joiner.int8.onnx",
                    },
                    modelType: "nemo_transducer",
                    debug: 0,
                    tokens: "tokens.txt",
                    provider: "cpu:/ort.config",
                    numThreads: 1,
                },
            },
            runtime,
        );
    } else {
        engine = new OfflineTts(
            {
                model: {
                    kokoro: {
                        model: "model.int8.onnx",
                        voices: "voices.bin",
                        tokens: "tokens.txt",
                        lexicon: "lexicon-us-en.txt,lexicon-zh.txt",
                    },
                    numThreads: 1,
                    debug: 0,
                    provider: "cpu",
                },
                ruleFsts: "number-zh.fst",
            },
            runtime,
        );
    }
    runtime.MountedFiles?.clear();
    for (const name of Object.keys(files)) FS.unlink(name);
}

function transcribe(samples) {
    const stream = engine.createStream();
    try {
        stream.acceptWaveform(16000, samples);
        engine.decode(stream);
        return engine.getResult(stream).text.trim();
    } finally {
        stream.free();
    }
}

function say({ text, voice, language, speed }) {
    if (language !== "en" && language !== "zh") throw new Error("Unsupported language");
    // Maple, Sol, Vale or a corresponding Mandarin speaker from the model's id2speaker table.
    const sid = language === "en" ? voice % 3 : [3, 4, 80][voice % 3];
    const audio = engine.generate({ text, sid, speed });
    if (!audio.samples.length) throw new Error("Empty speech");
    // The watermark is defined at 44.1 kHz. Kokoro generates mono 24 kHz samples.
    const ratio = audio.sampleRate / 44100;
    const samples = new Float32Array(Math.floor(audio.samples.length / ratio));
    for (let i = 0; i < samples.length; i++) {
        const at = i * ratio;
        const left = Math.floor(at);
        const first = audio.samples[left];
        samples[i] = first + (at - left) * ((audio.samples[left + 1] ?? first) - first);
    }
    return devMasteryWatermark.mark(samples);
}

self.onmessage = async ({ data }) => {
    const { type, id } = data;
    try {
        if (type === "open") {
            await open(data);
            self.postMessage({ type: "opened" });
        } else if (type === "cancel") {
            cancelled = Math.max(cancelled, data.upTo);
        } else if (id <= cancelled) {
            self.postMessage({ type: "cancelled", id });
        } else if (type === "transcribe") {
            self.postMessage({ type: "transcribed", id, text: transcribe(data.samples) });
        } else if (type === "say") {
            const samples = say(data);
            self.postMessage({ type: "said", id, sampleRate: 44100, samples }, [samples.buffer]);
        }
    } catch (error) {
        self.postMessage({ type: "failed", id: id ?? null, error: String(error) });
    }
};
