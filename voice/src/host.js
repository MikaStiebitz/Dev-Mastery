// The page the apps embed, invisibly, to give the tutor its natural voice. It downloads the model once, keeps
// it in this browser, and answers the app's messages. The app side is packages/account/src/voice/naturalVoice.ts.
//
// Why a page of its own, and not a worker of each app: twelve apps on three domains share one voice service,
// and this page can ask for shared memory (_headers), which makes the voice two to three times as fast.
//
//   app -> here   { devMasteryVoice: 1, type: "state" | "install" | "load" | "say" | "transcribe" | "cancel" | "remove", … }
//   here -> app   { devMasteryVoice: 1, type: "here" | "state" | "progress" | "ready" | "said" | "failed", … }
//                 "failed" carries an error: network, damaged, space, not_installed, slow, cancelled, engine
//
// Nothing that is said leaves the browser: text comes in by message and sound goes back by message.

const PROTOCOL = 1;
const requested = new URLSearchParams(location.search).get("model");
const model = requested === "parakeet" || requested === "kokoro" ? requested : "supertonic";
const manifestFile = model === "supertonic" ? "manifest.json" : model + ".json";
const CACHE = "dev-mastery-voice-v1" + (model === "supertonic" ? "" : "-" + model);
const SPEED_KEY = "dev-mastery-voice-speed";
/** The model takes a few hundred MB of memory; it is put away when nobody spoke for this long. */
const IDLE_MS = 5 * 60_000;
/** Steps to choose from, best first, each with the slowest pace (seconds of work per second of sound) it may have. */
const STEP_CHOICES = [
    { steps: 5, pace: 0.55 },
    { steps: 4, pace: 0.9 },
    { steps: 3, pace: 1.15 },
];

const OUR_SITES = /^https:\/\/(www\.)?(devmastery\.org|gitmastery\.me|sqlmastery\.app)$/;
const LOCAL = /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/;
const allowed = origin => OUR_SITES.test(origin) || (LOCAL.test(self.location.origin) && LOCAL.test(origin));

class VoiceError extends Error {
    constructor(code, detail = "") {
        super(detail ? `${code}: ${detail}` : code);
        this.code = code;
    }
}

/** WebAssembly with SIMD, a place to keep the model, and hashing to check it. */
function supported() {
    // The smallest module that uses a SIMD instruction.
    const simd = Uint8Array.of(
        ...[0, 97, 115, 109, 1, 0, 0, 0, 1, 5, 1, 96, 0, 1, 123, 3, 2, 1, 0, 10, 10, 1, 8, 0, 65, 0, 253, 15, 253, 98],
        11,
    );
    return (
        typeof WebAssembly === "object" &&
        WebAssembly.validate(simd) &&
        typeof caches === "object" &&
        typeof crypto.subtle === "object"
    );
}

/* ---------- Downloading and keeping the model ---------- */

let manifestPromise = null;

function readManifest() {
    manifestPromise ??= (async () => {
        const cache = await caches.open(CACHE);
        try {
            const response = await fetch(manifestFile);
            if (!response.ok) throw new Error(String(response.status));
            await cache.put(manifestFile, response.clone());
            return await response.json();
        } catch {
            // Offline: what was kept with the model still describes it.
            const kept = await cache.match(manifestFile);
            if (kept) return kept.json();
            throw new VoiceError("network");
        }
    })();
    manifestPromise.catch(() => (manifestPromise = null));
    return manifestPromise;
}

const partsOf = manifest => Object.values(manifest.files).flatMap(file => file.parts);

async function missingParts(manifest) {
    const cache = await caches.open(CACHE);
    const kept = new Set((await cache.keys()).map(request => new URL(request.url).pathname));
    return partsOf(manifest).filter(part => !kept.has(new URL(part.path, self.location.href).pathname));
}

async function fetchPart(part, onBytes) {
    const response = await fetch(part.path, { cache: "no-store" });
    if (!response.ok || !response.body) throw new VoiceError("network", `${part.path} ${response.status}`);
    const content = new Uint8Array(part.bytes);
    let at = 0;
    const reader = response.body.getReader();
    for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        if (at + value.length > content.length) throw new VoiceError("damaged", part.path);
        content.set(value, at);
        at += value.length;
        onBytes(at);
    }
    const digest = new Uint8Array(await crypto.subtle.digest("SHA-256", content));
    const sha256 = Array.from(digest, byte => byte.toString(16).padStart(2, "0")).join("");
    if (at !== part.bytes || sha256 !== part.sha256) throw new VoiceError("damaged", part.path);
    return content;
}

async function install(onProgress) {
    const manifest = await readManifest();
    const cache = await caches.open(CACHE);
    const wanted = new Set(partsOf(manifest).map(part => new URL(part.path, self.location.href).href));
    wanted.add(new URL(manifestFile, self.location.href).href);
    // Parts of an older version go first, so an update never needs twice the space.
    for (const request of await cache.keys()) if (!wanted.has(request.url)) await cache.delete(request);

    const missing = await missingParts(manifest);
    let loaded = manifest.bytes - missing.reduce((sum, part) => sum + part.bytes, 0);
    onProgress(loaded, manifest.bytes);
    for (const part of missing) {
        for (let attempt = 1; ; attempt += 1) {
            try {
                const content = await fetchPart(part, bytes => onProgress(loaded + bytes, manifest.bytes));
                await cache.put(part.path, new Response(content)).catch(error => {
                    throw new VoiceError("space", String(error));
                });
                break;
            } catch (error) {
                if (attempt === 3 || error.code === "space") {
                    throw error instanceof VoiceError ? error : new VoiceError("network", String(error));
                }
                await new Promise(resolve => setTimeout(resolve, attempt * 1000));
            }
        }
        loaded += part.bytes;
        onProgress(loaded, manifest.bytes);
    }
}

async function readFiles() {
    const manifest = await readManifest();
    const cache = await caches.open(CACHE);
    const files = {};
    for (const [name, file] of Object.entries(manifest.files)) {
        const content = new Uint8Array(file.bytes);
        let at = 0;
        for (const part of file.parts) {
            const kept = await cache.match(part.path);
            if (!kept) throw new VoiceError("not_installed");
            content.set(new Uint8Array(await kept.arrayBuffer()), at);
            at += part.bytes;
        }
        files[name] = content.buffer;
    }
    return files;
}

/* ---------- The engine ---------- */

let engine = null;
let loading = null;
let steps = 4;
let idle = 0;
const waiting = new Map();
function unload() {
    engine?.terminate();
    engine = null;
    loading = null;
    for (const { reject } of waiting.values()) reject(new VoiceError("cancelled"));
    waiting.clear();
}

function stayAwake() {
    clearTimeout(idle);
    idle = setTimeout(() => (waiting.size ? stayAwake() : unload()), IDLE_MS);
}

function work(message) {
    stayAwake();
    return new Promise((resolve, reject) => {
        waiting.set(message.id, { resolve, reject });
        engine.postMessage(message);
    });
}

function threads() {
    if (!self.crossOriginIsolated) return 1;
    return Math.min(Math.max(Math.floor((navigator.hardwareConcurrency || 2) / 2), 1), 4);
}

/**
 * How fast is this computer? Said once to warm up, once with a clock; remembered in this browser. The ids
 * are words, so an app's "cancel" (numbers) never stops the test.
 */
async function measure() {
    const kept = Number(localStorage.getItem(SPEED_KEY));
    const test = { type: "say", language: "en", voice: 0, speed: 1 };
    await work({ ...test, id: "warm-up", text: "Hi.", steps: 1 });
    if (STEP_CHOICES.some(choice => choice.steps === kept)) return kept;
    const { timing } = await work({ ...test, id: "test", text: "Hello, it is nice to talk to you today.", steps: 2 });
    const choice = STEP_CHOICES.find(({ steps: count, pace }) => timing.fixed + count * timing.step <= pace);
    if (!choice) throw new VoiceError("slow", JSON.stringify(timing));
    localStorage.setItem(SPEED_KEY, String(choice.steps));
    return choice.steps;
}

function load() {
    loading ??= (async () => {
        const files = await readFiles();
        engine = new Worker(model === "supertonic" ? "engine.js" : "sherpa.js");
        const opened = new Promise((resolve, reject) => {
            waiting.set("open", { resolve, reject });
            engine.onerror = event => {
                const failure = new VoiceError("engine", event.message);
                for (const request of waiting.values()) request.reject(failure);
                unload();
            };
        });
        engine.onmessage = event => {
            const { type, id, ...result } = event.data;
            const key = type === "opened" || id === null ? "open" : id;
            const request = waiting.get(key);
            waiting.delete(key);
            if (type === "failed") request?.reject(new VoiceError("engine", result.error));
            else if (type === "cancelled") request?.reject(new VoiceError("cancelled"));
            else request?.resolve(result);
        };
        engine.postMessage({ type: "open", model, files, threads: threads() }, Object.values(files));
        await opened;
        if (model === "supertonic") steps = await measure();
        stayAwake();
    })();
    loading.catch(unload);
    return loading;
}

/* ---------- Talking to the app ---------- */

const handlers = {
    async state() {
        if (!supported()) return { type: "state", supported: false, installed: false, bytes: 0 };
        const manifest = await readManifest();
        const missing = await missingParts(manifest);
        return { type: "state", supported: true, installed: missing.length === 0, bytes: manifest.bytes };
    },
    async install(_message, reply) {
        let last = 0;
        await install((loaded, total) => {
            const now = performance.now();
            if (loaded < total && now - last < 150) return;
            last = now;
            reply({ type: "progress", loaded, total });
        });
        return handlers.state();
    },
    async load() {
        await load();
        return { type: "ready", steps };
    },
    async transcribe({ id, samples }) {
        if (
            model !== "parakeet" ||
            !(samples instanceof Float32Array) ||
            !samples.length ||
            samples.length > 16000 * 65
        )
            throw new VoiceError("engine");
        await load();
        const { text } = await work({ type: "transcribe", id, samples });
        return { type: "transcribed", text };
    },
    async say({ id, text, language, voice, speed }) {
        if (
            model === "parakeet" ||
            typeof text !== "string" ||
            text.length > 1000 ||
            !Number.isInteger(voice) ||
            voice < 0 ||
            voice > 9 ||
            !(speed >= 0.5 && speed <= 2)
        )
            throw new VoiceError("engine");
        await load();
        const { samples, sampleRate } = await work({ type: "say", id, text, language, voice, speed, steps });
        return { type: "said", samples, sampleRate };
    },
    async cancel({ upTo }) {
        engine?.postMessage({ type: "cancel", upTo });
        return null;
    },
    async remove() {
        unload();
        manifestPromise = null;
        if (model === "supertonic") localStorage.removeItem(SPEED_KEY);
        await caches.delete(CACHE);
        return handlers.state();
    },
};

self.addEventListener("message", event => {
    const message = event.data;
    if (event.source !== self.parent || !allowed(event.origin) || message?.devMasteryVoice !== PROTOCOL) return;
    const handler = Object.hasOwn(handlers, message.type) ? handlers[message.type] : null;
    if (!handler) return;
    const reply = answer =>
        event.source.postMessage({ devMasteryVoice: PROTOCOL, request: message.request, ...answer }, event.origin, [
            ...(answer.samples ? [answer.samples.buffer] : []),
        ]);
    handler(message, reply).then(
        answer => answer && reply(answer),
        error =>
            reply({
                type: "failed",
                error: error instanceof VoiceError ? error.code : "engine",
                detail: String(error),
            }),
    );
});

// The app waits for this line before it asks anything (and gives up when it never comes).
if (self.parent !== self) self.parent.postMessage({ devMasteryVoice: PROTOCOL, type: "here", model }, "*");
