// Was this sound made by the tutor's voice? Looks for the mark that voice/src/watermark.js puts into it.
//
//   node voice/detect.mjs recording.mp3 [more files]     (needs ffmpeg for decoding)

import { execFileSync } from "node:child_process";

import "./src/watermark.js";

const { SAMPLE_RATE, THRESHOLD, score } = globalThis.devMasteryWatermark;

for (const file of process.argv.slice(2)) {
    const raw = execFileSync(
        "ffmpeg",
        ["-v", "error", "-i", file, "-f", "f32le", "-ac", "1", "-ar", String(SAMPLE_RATE), "-"],
        { maxBuffer: 1 << 29 },
    );
    const found = score(new Float32Array(raw.buffer, raw.byteOffset, Math.floor(raw.length / 4)).slice());
    console.log(
        `${file}: ${found >= THRESHOLD ? "AI voice of Dev Mastery" : "no mark found"} (score ${found.toFixed(1)})`,
    );
}
