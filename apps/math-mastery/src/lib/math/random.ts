/**
 * A seedable random source for task generators (mulberry32): the same seed always gives the same
 * task, so a test can replay a generator, and a learner gets new numbers by getting a new seed.
 */
export interface Rng {
    /** A float in [0, 1). */
    next(): number;
    /** A whole number in [min, max], both included. */
    int(min: number, max: number): number;
    /** A whole number in [min, max] that is not 0 (and not in `except`). */
    nonzero(min: number, max: number, except?: readonly number[]): number;
    pick<T>(items: readonly T[]): T;
    /** A copy in random order. */
    shuffle<T>(items: readonly T[]): T[];
    /** Heads or tails. */
    sign(): 1 | -1;
    bool(): boolean;
}

export function seededRandom(seed: number): () => number {
    let state = seed >>> 0;
    return () => {
        state = (state + 0x6d2b79f5) >>> 0;
        let t = state;
        t = Math.imul(t ^ (t >>> 15), t | 1);
        t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
}

export function createRng(seed: number): Rng {
    const next = seededRandom(seed);
    const int = (min: number, max: number) => min + Math.floor(next() * (max - min + 1));
    const rng: Rng = {
        next,
        int,
        nonzero(min, max, except = []) {
            for (let attempt = 0; attempt < 200; attempt += 1) {
                const value = int(min, max);
                if (value !== 0 && !except.includes(value)) return value;
            }
            throw new Error(`no number in [${min}, ${max}] without 0 and ${except.join(", ")}`);
        },
        pick: items => items[Math.floor(next() * items.length)]!,
        shuffle(items) {
            const copy = [...items];
            for (let index = copy.length - 1; index > 0; index -= 1) {
                const other = Math.floor(next() * (index + 1));
                [copy[index], copy[other]] = [copy[other]!, copy[index]!];
            }
            return copy;
        },
        sign: () => (next() < 0.5 ? 1 : -1),
        bool: () => next() < 0.5,
    };
    return rng;
}
