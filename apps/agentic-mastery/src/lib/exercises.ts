import type {
    BuilderExercise,
    DiffExercise,
    MatchExercise,
    OrderExercise,
    Question,
    SpotExercise,
} from "~/content/types";

/** Pure helpers for the interactive exercises: grading and the stable shuffle. */

/** A small seeded generator, so a level shows the same scrambled order on every render and in tests. */
export function seededRandom(seed: string): () => number {
    let h = 1779033703 ^ seed.length;
    for (let i = 0; i < seed.length; i += 1) {
        h = Math.imul(h ^ seed.charCodeAt(i), 3432918353);
        h = (h << 13) | (h >>> 19);
    }
    let a = h >>> 0;
    return () => {
        a = (a + 0x6d2b79f5) >>> 0;
        let t = a;
        t = Math.imul(t ^ (t >>> 15), t | 1);
        t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
}

/** A shuffle that is never the identity (for two or more items), so "already solved" never shows. */
export function shuffled<T>(items: readonly T[], seed: string): T[] {
    if (items.length < 2) return [...items];
    const random = seededRandom(seed);
    for (let attempt = 0; attempt < 20; attempt += 1) {
        const copy = [...items];
        for (let i = copy.length - 1; i > 0; i -= 1) {
            const j = Math.floor(random() * (i + 1));
            [copy[i], copy[j]] = [copy[j]!, copy[i]!];
        }
        if (copy.some((item, index) => item !== items[index])) return copy;
    }
    return [...items.slice(1), items[0]!];
}

/* ── Quiz ── */

export function correctIndexes(question: Question): number[] {
    return question.choices.flatMap((choice, index) => (choice.correct ? [index] : []));
}

export function isAnswerCorrect(question: Question, picked: readonly number[]): boolean {
    const right = correctIndexes(question);
    return picked.length === right.length && right.every(index => picked.includes(index));
}

/* ── Order ── */

/** Whether the item is right at this place: it belongs there, or its group (`anyOrder`) does. */
export function orderFits(exercise: OrderExercise, index: number, id: string | undefined): boolean {
    const here = exercise.items[index]?.id;
    if (here === undefined || id === undefined) return false;
    return here === id || (exercise.anyOrder ?? []).some(group => group.includes(here) && group.includes(id));
}

export function orderCorrect(exercise: OrderExercise, ids: readonly string[]): boolean {
    return (
        ids.length === exercise.items.length &&
        new Set(ids).size === ids.length &&
        ids.every((id, index) => orderFits(exercise, index, id))
    );
}

/** How many items sit in the right place. */
export function orderPlaced(exercise: OrderExercise, ids: readonly string[]): number {
    return ids.filter((id, index) => orderFits(exercise, index, id)).length;
}

/* ── Match ── */

/** `assignment` maps a pair's left id to the right id the learner chose for it. */
export function matchCorrect(exercise: MatchExercise, assignment: Readonly<Record<string, string>>): boolean {
    return exercise.pairs.every(pair => assignment[pair.id] === pair.id);
}

/* ── Spot the risk ── */

export function riskIds(exercise: SpotExercise): string[] {
    return exercise.risks.map(risk => risk.step);
}

export interface SpotResult {
    found: string[];
    missed: string[];
    wrong: string[];
    complete: boolean;
}

export function gradeSpot(exercise: SpotExercise, picked: readonly string[]): SpotResult {
    const risky = new Set(riskIds(exercise));
    const found = picked.filter(id => risky.has(id));
    const wrong = picked.filter(id => !risky.has(id));
    const missed = [...risky].filter(id => !picked.includes(id));
    return { found, missed, wrong, complete: missed.length === 0 && wrong.length === 0 };
}

/* ── Review a diff ── */

export interface DiffResult {
    /** Indexes into `findings` with at least one of their lines marked. */
    found: number[];
    /** Marked lines that belong to no finding. */
    wrong: string[];
    complete: boolean;
}

export function gradeDiff(exercise: DiffExercise, picked: readonly string[]): DiffResult {
    const marked = new Set(picked);
    const flagged = new Set(exercise.findings.flatMap(finding => finding.lines));
    const found = exercise.findings.flatMap((finding, index) =>
        finding.lines.some(id => marked.has(id)) ? [index] : [],
    );
    const wrong = picked.filter(id => !flagged.has(id));
    return { found, wrong, complete: found.length === exercise.findings.length && wrong.length === 0 };
}

/* ── Builder ── */

export type { BuilderExercise };
