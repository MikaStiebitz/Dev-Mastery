/** The mark in the tutor's natural voice that says a machine made the sound (Art. 50(2) EU AI Act). */

import { readFileSync } from "node:fs";
import { join } from "node:path";

import { describe, expect, it } from "vitest";

import "../../../voice/src/watermark.js";

interface Watermark {
    SAMPLE_RATE: number;
    THRESHOLD: number;
    mark(samples: Float32Array): Float32Array;
    score(samples: Float32Array): number;
}

const { SAMPLE_RATE, THRESHOLD, mark, score } = (globalThis as unknown as { devMasteryWatermark: Watermark })
    .devMasteryWatermark;

/** Something like speech: a voiced tone with syllables, a little hiss, and a pause after every second. */
function speech(seconds: number): Float32Array {
    let seed = 7;
    const hiss = () => ((seed = (seed * 48271) % 2147483647) / 2147483647) * 2 - 1;
    return Float32Array.from({ length: Math.round(seconds * SAMPLE_RATE) }, (_, i) => {
        const t = i / SAMPLE_RATE;
        if (t % 1 > 0.8) return 0;
        let voiced = 0;
        for (let k = 1; k <= 20; k += 1) voiced += Math.sin(2 * Math.PI * 140 * k * t) / k;
        return 0.2 * Math.abs(Math.sin(2 * Math.PI * 2 * t)) * (voiced + 0.3 * hiss());
    });
}

describe("the voice watermark", () => {
    const plain = speech(3);
    const marked = mark(plain.slice());

    it("is found in marked sound and not in unmarked sound", () => {
        expect(score(marked)).toBeGreaterThan(THRESHOLD);
        expect(score(plain)).toBeLessThan(THRESHOLD);
    });

    it("is found in a piece cut out of the middle, at a lower volume", () => {
        const piece = marked.slice(12_345, 12_345 + SAMPLE_RATE).map(value => value / 4);
        expect(score(piece)).toBeGreaterThan(THRESHOLD);
    });

    it("stays far below the speech and leaves silence silent", () => {
        let signal = 0;
        let added = 0;
        for (let i = 0; i < plain.length; i += 1) {
            signal += plain[i]! ** 2;
            added += (marked[i]! - plain[i]!) ** 2;
        }
        expect(10 * Math.log10(added / signal)).toBeLessThan(-35);
        expect(mark(new Float32Array(SAMPLE_RATE)).every(value => value === 0)).toBe(true);
    });

    it("is declared in the recorded samples of the Pro page", () => {
        for (const language of ["de", "en", "es", "hi", "pt-BR", "tr"]) {
            const file = join(__dirname, `../../../apps/hub/public/pro/tutor-voice-${language}.mp3`);
            expect(readFileSync(file).includes("trainedAlgorithmicMedia"), language).toBe(true);
        }
    });
});
