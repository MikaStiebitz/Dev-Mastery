import { quizBankProblems } from "@mastery/app/quiz";
import { fireEvent, render, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { GIT_PLACEMENT_QUIZ } from "~/config/placementQuiz";
import { QUIZ_TRANSLATIONS } from "~/config/placementQuizTexts";
import { translations } from "~/translations";

/** The one-minute quiz on the first-visit difficulty dialog: it preselects the difficulty it recommends. */

const en = translations.en as Record<string, string>;
const setCurrentDifficulty = vi.fn();

vi.mock("~/contexts/LanguageContext", () => ({
    useLanguage: () => ({ t: (key: string) => en[key] ?? key, language: "en" }),
}));
vi.mock("~/contexts/GameContext", () => ({
    useGameContext: () => ({ currentDifficulty: "beginner", setCurrentDifficulty }),
}));

const { DifficultySelector } = await import("~/components/DifficultySelector");

const normalize = (text: string) => text.replace(/\s+/g, " ");

/** Clicks the right option of the question on screen, looked up in the bank. */
function answerRight(dialog: HTMLElement) {
    const question = GIT_PLACEMENT_QUIZ.find(
        entry =>
            within(dialog).queryByText(entry.prompt.en, { selector: "p" }) &&
            (!entry.code || within(dialog).queryByText(normalize(entry.code))),
    )!;
    const right = question.options[question.answer]!.en;
    const button = within(dialog)
        .getAllByRole("button")
        .find(candidate => candidate.textContent?.endsWith(right));
    fireEvent.click(button!);
}

describe("the placement quiz in Git Mastery", () => {
    it("has a valid bank", () => {
        expect(quizBankProblems(GIT_PLACEMENT_QUIZ)).toEqual([]);
    });

    it("has every text that is not a command in all seven languages", () => {
        const texts = GIT_PLACEMENT_QUIZ.flatMap(({ topic, prompt, options }) => [topic, prompt, ...options]);
        const isCommand = /^(git [a-z-]+( .*)?|squash|fixup|drop|edit)$/;
        const words = texts.filter(({ en, de }) => en !== de || !isCommand.test(en));
        expect(words.filter(({ en }) => !QUIZ_TRANSLATIONS[en]).map(({ en }) => en)).toEqual([]);
        // Nothing left over from a text that has changed since
        const inUse = new Set(texts.map(({ en }) => en));
        expect(Object.keys(QUIZ_TRANSLATIONS).filter(en => !inUse.has(en))).toEqual([]);
    });

    it("recommends pro after a perfect run and starts it on confirm", () => {
        render(<DifficultySelector isOpen onClose={() => {}} isInitialSelection />);
        const dialog = screen.getByRole("dialog");
        fireEvent.click(within(dialog).getByRole("button", { name: /Quick test, one minute/ }));
        for (let index = 0; index < 8; index += 1) answerRight(dialog);

        expect(within(dialog).getByText("8 of 8 right")).toBeInTheDocument();
        expect(within(dialog).getByRole("radio", { checked: true })).toHaveTextContent(en["difficulty.pro"]!);
        fireEvent.click(within(dialog).getByRole("button", { name: en["difficulty.startLearning"] }));
        expect(setCurrentDifficulty).toHaveBeenCalledWith("pro");
    });

    it("is not offered when the difficulty is changed later", () => {
        render(<DifficultySelector isOpen onClose={() => {}} />);
        expect(screen.queryByRole("button", { name: /Quick test/ })).toBeNull();
    });
});
