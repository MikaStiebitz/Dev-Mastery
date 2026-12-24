"use client";

import { useSyncExternalStore } from "react";

/**
 * Practice without a chat: rounds of multiple-choice questions the tutor writes, and the deck of the ones the
 * learner got wrong, which come back after a day, three days and a week. The deck lives in this browser and
 * costs nothing: a question that was written once is asked again without the model.
 */

export interface PracticeQuestion {
    topic: string;
    q: string;
    options: readonly string[];
    /** Index into `options`. */
    answer: number;
    why: string;
}

/** The model likes to put the right answer in the same place, so the options are mixed here. */
export function shuffled(question: PracticeQuestion, random: () => number = Math.random): PracticeQuestion {
    const order = question.options.map((_, index) => index);
    for (let i = order.length - 1; i > 0; i -= 1) {
        const j = Math.floor(random() * (i + 1));
        [order[i], order[j]] = [order[j]!, order[i]!];
    }
    return {
        ...question,
        options: order.map(index => question.options[index]!),
        answer: order.indexOf(question.answer),
    };
}

function toQuestion(raw: unknown): PracticeQuestion | null {
    if (typeof raw !== "object" || raw === null) return null;
    const { topic, q, options, answer, why } = raw as Record<string, unknown>;
    if (typeof q !== "string" || !q.trim() || !Array.isArray(options) || options.length < 2) return null;
    if (!options.every((option): option is string => typeof option === "string" && option.trim() !== "")) return null;
    // Two identical options cannot be told apart, so there is no fair answer.
    if (new Set(options.map(option => option.trim())).size !== options.length) return null;
    if (typeof answer !== "number" || !Number.isInteger(answer) || answer < 0 || answer >= options.length) return null;
    // "A) git log" and "1. git log" get their letter from us.
    const clean = options.map(option => option.trim().replace(/^[A-Da-d][).:]\s+/, ""));
    return {
        topic: typeof topic === "string" ? topic.trim() : "",
        q: q.trim(),
        options: clean,
        answer,
        why: typeof why === "string" ? why.trim() : "",
    };
}

/**
 * The questions that are complete so far, out of a round that may still be streaming:
 * `{"questions":[{…},{…},{"topic":"He`. Reads object by object, so the first question can be asked while the
 * model writes the others. A question that makes no sense is left out.
 */
export function parseRound(text: string): PracticeQuestion[] {
    const out: PracticeQuestion[] = [];
    const list = text.indexOf("[");
    if (list < 0) return out;
    let depth = 0;
    let start = -1;
    let inString = false;
    for (let i = list + 1; i < text.length; i += 1) {
        const char = text[i];
        if (inString) {
            if (char === "\\") i += 1;
            else if (char === '"') inString = false;
            continue;
        }
        if (char === '"') inString = true;
        else if (char === "{") {
            if (depth === 0) start = i;
            depth += 1;
        } else if (char === "}") {
            depth -= 1;
            if (depth !== 0 || start < 0) continue;
            try {
                const question = toQuestion(JSON.parse(text.slice(start, i + 1)));
                if (question) out.push(question);
            } catch {
                // Not valid JSON after all: skip this one.
            }
        } else if (char === "]" && depth === 0) break;
    }
    return out;
}

/* ---------- Which round of a level comes next ---------- */

const ROUNDS_KEY = (app: string) => `dev-mastery-ai-rounds:${app}`;

/** Rounds of this page finished or started so far; counts this one. */
export function countRound(app: string, page: string): number {
    try {
        const raw = JSON.parse(window.localStorage.getItem(ROUNDS_KEY(app)) ?? "{}") as Record<string, unknown>;
        const before = typeof raw[page] === "number" ? raw[page] : 0;
        delete raw[page];
        const recent = Object.fromEntries([...Object.entries(raw), [page, before + 1]].slice(-60));
        window.localStorage.setItem(ROUNDS_KEY(app), JSON.stringify(recent));
        return before;
    } catch {
        return 0;
    }
}

/* ---------- The deck of questions to come back to ---------- */

export interface ReviewCard extends PracticeQuestion {
    /** How often in a row it was answered correctly since it went in. */
    box: number;
    /** When it is due again, in milliseconds since 1970. */
    due: number;
}

const DAY = 24 * 60 * 60_000;
/** Days until a card comes back after it was answered correctly 0, 1 and 2 times. After that it is learned. */
const WAIT_DAYS = [1, 3, 7] as const;
const MAX_CARDS = 120;
const DECK_KEY = (app: string) => `dev-mastery-ai-review:${app}`;

const decks = new Map<string, readonly ReviewCard[]>();
const listeners = new Set<() => void>();
const EMPTY: readonly ReviewCard[] = [];

function readDeck(app: string): readonly ReviewCard[] {
    const known = decks.get(app);
    if (known) return known;
    let deck: readonly ReviewCard[] = EMPTY;
    try {
        const raw = JSON.parse(window.localStorage.getItem(DECK_KEY(app)) ?? "[]") as unknown;
        if (Array.isArray(raw)) {
            deck = raw.flatMap((entry: unknown) => {
                const question = toQuestion(entry);
                const { box, due } = (entry ?? {}) as { box?: unknown; due?: unknown };
                return question && typeof box === "number" && typeof due === "number"
                    ? [{ ...question, box, due }]
                    : [];
            });
        }
    } catch {
        // Unreadable: start over.
    }
    decks.set(app, deck);
    return deck;
}

function writeDeck(app: string, deck: readonly ReviewCard[]): void {
    decks.set(app, deck);
    try {
        window.localStorage.setItem(DECK_KEY(app), JSON.stringify(deck));
    } catch {
        // Storage refused: the deck lasts until the page is closed.
    }
    for (const listener of listeners) listener();
}

export function useReviewDeck(app: string): readonly ReviewCard[] {
    return useSyncExternalStore(
        listener => {
            listeners.add(listener);
            return () => listeners.delete(listener);
        },
        () => readDeck(app),
        () => EMPTY,
    );
}

/** The cards due now, the longest waiting first. */
export function dueCards(deck: readonly ReviewCard[], now = Date.now()): ReviewCard[] {
    return deck.filter(card => card.due <= now).sort((a, b) => a.due - b.due);
}

/**
 * Note how a question went. Wrong: it goes into the deck (or back to its start) and returns tomorrow. Right:
 * a card in the deck waits longer, and leaves after the third time. A question that was never wrong is not kept.
 */
export function recordAnswer(app: string, question: PracticeQuestion, correct: boolean, now = Date.now()): void {
    const deck = readDeck(app);
    const card = deck.find(entry => entry.q === question.q);
    const others = deck.filter(entry => entry !== card);
    if (!correct) {
        const { topic, q, options, answer, why } = question;
        const again = { topic, q, options, answer, why, box: 0, due: now + WAIT_DAYS[0] * DAY };
        writeDeck(app, [...others, again].slice(-MAX_CARDS));
        return;
    }
    if (!card) return;
    const box = card.box + 1;
    const wait = WAIT_DAYS[box];
    writeDeck(app, wait === undefined ? others : [...others, { ...card, box, due: now + wait * DAY }]);
}

/** Test hook: forget what was read from storage. */
export function resetReviewDecksForTests(): void {
    decks.clear();
}
