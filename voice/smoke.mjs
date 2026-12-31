// Run after build.mjs with serve.mjs running. Uses the model's real multilingual samples, no microphone.
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { chromium } from "playwright-core";

const url = "http://127.0.0.1:" + (process.env.PORT || 4790) + "/voice/v1/";
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM || "/usr/bin/chromium" });
try {
    const page = await browser.newPage();
    page.on("console", message => console.log(message.text().slice(0, 400)));
    page.on("pageerror", error => console.error(error));
    await page.goto(url);
    // Keep this deterministic even on a busy CI runner. Production measures latency on first use.
    await page.evaluate(() => localStorage.setItem("dev-mastery-voice-speed", "4"));
    await page.evaluate(() => {
        let request = 0;
        const frames = {};
        window.call = async (model, type, data = {}) => {
            if (!frames[model]) {
                const frame = (frames[model] = document.createElement("iframe"));
                frame.src = "?model=" + model;
                await new Promise(resolve => {
                    frame.onload = resolve;
                    document.body.append(frame);
                });
            }
            const target = frames[model].contentWindow;
            const id = ++request;
            return new Promise((resolve, reject) => {
                const timeout = setTimeout(() => reject(new Error(model + " " + type + " timed out")), 180000);
                const receive = event => {
                    const reply = event.data;
                    if (event.source !== target || reply.request !== id || reply.type === "progress") return;
                    clearTimeout(timeout);
                    removeEventListener("message", receive);
                    if (reply.type === "failed") reject(Error(reply.detail));
                    else resolve(reply);
                };
                addEventListener("message", receive);
                target.postMessage({ devMasteryVoice: 1, type, id, request: id, ...data }, location.origin);
            });
        };
        window.sounds = {};
    });
    const run = (model, type) => page.evaluate(([name, task]) => window.call(name, task), [model, type]);
    for (const model of ["kokoro", "supertonic", "parakeet"]) {
        if (process.env.MODEL && process.env.MODEL !== model) continue;
        assert.equal((await run(model, "state")).installed, false);
        assert.equal((await run(model, "install")).installed, true);
        console.log(model, await run(model, "load"));
        if (model === "parakeet") continue;
        const sentences =
            model === "kokoro"
                ? { en: "Hello, what would you like to learn today?", zh: "你好，今天想学什么？" }
                : { de: "Hallo, was möchtest du heute lernen?" };
        for (const [language, text] of Object.entries(sentences)) {
            const seconds = await page.evaluate(
                async ({ model, language, text }) => {
                    const { samples, sampleRate } = await window.call(model, "say", {
                        text,
                        language,
                        voice: 0,
                        speed: 1,
                    });
                    if (
                        sampleRate !== 44100 ||
                        !samples.every(Number.isFinite) ||
                        !samples.some(n => Math.abs(n) > 0.05)
                    )
                        throw Error("No sound");
                    const ctx = new OfflineAudioContext(1, Math.ceil((samples.length * 16000) / sampleRate), 16000);
                    const source = ctx.createBufferSource();
                    source.buffer = ctx.createBuffer(1, samples.length, sampleRate);
                    source.buffer.copyToChannel(samples, 0);
                    source.connect(ctx.destination);
                    source.start();
                    window.sounds[language] = (await ctx.startRendering()).getChannelData(0);
                    return samples.length / sampleRate;
                },
                { model, language, text },
            );
            console.log(language, seconds);
            assert.ok(seconds > 0.6 && seconds < 12);
        }
    }
    if (!process.env.MODEL || process.env.MODEL === "parakeet") {
        for (const language of ["en", "de", "fr", "es"]) {
            const path = "./.cache/parakeet/sherpa-onnx-nemo-parakeet-tdt-0.6b-v3-int8/test_wavs/" + language + ".wav";
            const wav = await readFile(new URL(path, import.meta.url));
            const transcript = await page.evaluate(async base64 => {
                const bytes = Uint8Array.from(atob(base64), c => c.charCodeAt(0));
                const wave = await new OfflineAudioContext(1, 1, 16000).decodeAudioData(bytes.buffer);
                return (await window.call("parakeet", "transcribe", { samples: wave.getChannelData(0) })).text;
            }, wav.toString("base64"));
            console.log(language, transcript);
            assert.match(transcript, { en: /country/i, de: /Wurst/i, fr: /pays/i, es: /país/i }[language]);
        }
        if (!process.env.MODEL) {
            for (const language of ["en", "de"]) {
                const transcript = await page.evaluate(
                    async lang => (await window.call("parakeet", "transcribe", { samples: window.sounds[lang] })).text,
                    language,
                );
                console.log(language, transcript);
                assert.match(transcript, language === "en" ? /learn/i : /lernen/i);
            }
        }
    }
    for (const model of ["kokoro", "supertonic", "parakeet"]) {
        if (!process.env.MODEL || model === process.env.MODEL)
            assert.equal((await run(model, "remove")).installed, false);
    }
} finally {
    await browser.close();
}
