// The mark that says "a machine said this" (Art. 50(2) EU AI Act). Every sentence the natural voice makes
// carries it: a fixed pseudo-random noise, far below the speech and as loud as the speech is at that moment,
// so there is nothing in the pauses. It survives saving and compressing the sound, and `node voice/detect.mjs
// <file>` finds it again. Changing anything here makes the sound recorded so far unreadable for the detector.
//
// A classic script, because engine.js loads it with importScripts and Node imports it for the tools and tests.

(scope => {
    const SAMPLE_RATE = 44100;
    /** The noise repeats after this many samples, about a fifth of a second. */
    const PERIOD = 8192;
    /** Where the noise lives: the range speech fills and every codec keeps. */
    const FROM_HZ = 1000;
    const TO_HZ = 8000;
    /** How loud the noise is next to the speech around it: -38 dB. */
    const STRENGTH = 0.0125;
    const BLOCK = 512;
    /** A sound is taken as marked from this score on. Unmarked sound stays below 5, marked sentences above 10. */
    const THRESHOLD = 7;

    let kept = null;

    /** One period of the noise, the same in every browser and in Node: tones of equal loudness, random phases. */
    function key() {
        if (kept) return kept;
        let seed = 0x44657641;
        const random = () => {
            seed = (seed + 0x6d2b79f5) >>> 0;
            let t = seed;
            t = Math.imul(t ^ (t >>> 15), t | 1);
            t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
            return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
        };
        const cosine = Float64Array.from({ length: PERIOD }, (_, i) => Math.cos((2 * Math.PI * i) / PERIOD));
        const out = new Float64Array(PERIOD);
        const first = Math.ceil((FROM_HZ * PERIOD) / SAMPLE_RATE);
        const last = Math.floor((TO_HZ * PERIOD) / SAMPLE_RATE);
        for (let tone = first; tone <= last; tone += 1) {
            const phase = Math.floor(random() * PERIOD);
            for (let i = 0; i < PERIOD; i += 1) out[i] += cosine[(tone * i + phase) % PERIOD];
        }
        const rms = Math.sqrt(out.reduce((sum, value) => sum + value * value, 0) / PERIOD);
        kept = Float32Array.from(out, value => value / rms);
        return kept;
    }

    /** The loudness of the samples around every sample, without steps between the blocks. */
    function loudness(samples) {
        const blocks = new Float64Array(Math.max(Math.ceil(samples.length / BLOCK), 1));
        for (let b = 0; b < blocks.length; b += 1) {
            const end = Math.min((b + 1) * BLOCK, samples.length);
            let sum = 0;
            for (let i = b * BLOCK; i < end; i += 1) sum += samples[i] * samples[i];
            blocks[b] = Math.sqrt(sum / Math.max(end - b * BLOCK, 1));
        }
        const out = new Float32Array(samples.length);
        for (let i = 0; i < samples.length; i += 1) {
            const at = Math.min(Math.max(i / BLOCK - 0.5, 0), blocks.length - 1);
            const low = Math.floor(at);
            const high = Math.min(low + 1, blocks.length - 1);
            out[i] = blocks[low] + (blocks[high] - blocks[low]) * (at - low);
        }
        return out;
    }

    /** Puts the mark into the samples (mono, 44.1 kHz), in place. */
    function mark(samples) {
        const noise = key();
        const level = loudness(samples);
        for (let i = 0; i < samples.length; i += 1) {
            const value = samples[i] + STRENGTH * level[i] * noise[i % PERIOD];
            samples[i] = Math.max(-1, Math.min(1, value));
        }
        return samples;
    }

    /**
     * How clearly the mark is in the samples: how far the best match stands out from all the others, in
     * standard deviations. The sound may be cut anywhere, so every shift of the noise is tried.
     */
    function score(samples) {
        const noise = key();
        // The difference of neighbours lifts the high tones, where the mark is strong next to the speech.
        const sharp = new Float32Array(samples.length);
        for (let i = 1; i < samples.length; i += 1) sharp[i] = samples[i] - samples[i - 1];
        const level = loudness(sharp);
        const folded = new Float64Array(PERIOD);
        for (let i = 0; i < sharp.length; i += 1) {
            if (level[i] > 1e-5) folded[i % PERIOD] += sharp[i] / level[i];
        }
        const wanted = Float32Array.from(noise, (value, i) => value - noise[(i + PERIOD - 1) % PERIOD]);
        const matches = new Float64Array(PERIOD);
        let best = -Infinity;
        let sum = 0;
        let squares = 0;
        for (let shift = 0; shift < PERIOD; shift += 1) {
            let match = 0;
            for (let i = 0; i < PERIOD; i += 1) match += folded[i] * wanted[(i + shift) & (PERIOD - 1)];
            matches[shift] = match;
            best = Math.max(best, match);
            sum += match;
            squares += match * match;
        }
        const mean = sum / PERIOD;
        const deviation = Math.sqrt(Math.max(squares / PERIOD - mean * mean, 0));
        return deviation ? (best - mean) / deviation : 0;
    }

    scope.devMasteryWatermark = { SAMPLE_RATE, THRESHOLD, mark, score };
})(typeof self === "object" ? self : globalThis);
