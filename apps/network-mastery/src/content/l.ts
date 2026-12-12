import type { Localized, Question } from "./types";

/** `{ en, de }` in one short call, for the content files. */
export const l = (en: string, de: string): Localized => ({ en, de });

/** A single-answer question: the right choice first (the screen shuffles them), then the wrong ones. */
export function q(id: string, prompt: Localized, right: Localized, wrong: readonly Localized[], explain: Localized, code?: string): Question {
    return { id, prompt, code, choices: [{ text: right, correct: true }, ...wrong.map(text => ({ text }))], explain };
}

/** A question with several right answers: tick all of them. */
export function qm(id: string, prompt: Localized, right: readonly Localized[], wrong: readonly Localized[], explain: Localized, code?: string): Question {
    return {
        id,
        prompt,
        code,
        multiple: true,
        choices: [...right.map(text => ({ text, correct: true })), ...wrong.map(text => ({ text }))],
        explain,
    };
}

/** The same text in both languages (commands, addresses, protocol names). */
export const same = (text: string): Localized => ({ en: text, de: text });
