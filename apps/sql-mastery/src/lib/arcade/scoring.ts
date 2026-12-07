/**
 * The arcade's one scoring rule, so every game counts the same way and the result screen can show
 * exactly what the game showed: a solved round pays a base, minus a penalty per wrong try, plus a
 * bonus per second left on the clock. A round that runs out or is answered wrong pays nothing.
 */

export const ROUNDS_PER_GAME = 6;
export const BASE_POINTS = 100;
export const MISTAKE_PENALTY = 25;
export const POINTS_PER_SECOND = 5;

export function roundPoints(correct: boolean, secondsLeft: number, mistakes = 0): number {
    if (!correct) return 0;
    const base = Math.max(0, BASE_POINTS - MISTAKE_PENALTY * Math.max(0, mistakes));
    return base + POINTS_PER_SECOND * Math.max(0, Math.floor(secondsLeft));
}

/** The best a game can score: every round right on the first try in no time at all. */
export function maxScore(secondsPerRound: number, rounds = ROUNDS_PER_GAME): number {
    return rounds * roundPoints(true, secondsPerRound);
}

export type Random = () => number;

/** A shuffled copy (Fisher-Yates). Tests pass their own `random` to get a fixed order. */
export function shuffle<T>(items: readonly T[], random: Random = Math.random): T[] {
    const copy = [...items];
    for (let index = copy.length - 1; index > 0; index--) {
        const other = Math.floor(random() * (index + 1));
        [copy[index], copy[other]] = [copy[other]!, copy[index]!];
    }
    return copy;
}

/** `count` items drawn at random without repeats. */
export function draw<T>(items: readonly T[], count: number, random: Random = Math.random): T[] {
    return shuffle(items, random).slice(0, count);
}
