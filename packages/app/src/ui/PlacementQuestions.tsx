"use client";

import type { PlacementQuestion } from "../defineApp";
import { localize } from "../registry";
import type { AppTranslate } from "../strings";

export interface PlacementQuestionsProps {
    questions: readonly PlacementQuestion[];
    answers: Readonly<Record<string, number>>;
    onAnswer: (questionId: string, answerIndex: number) => void;
    language: string;
    t: AppTranslate;
}

/** The app's placement questions as one list of pill buttons, shared by the card and the first-visit dialog. */
export function PlacementQuestions({ questions, answers, onAnswer, language, t }: PlacementQuestionsProps) {
    return (
        <ol className="mt-4 grid gap-4">
            {questions.map((question, index) => (
                <li key={question.id}>
                    <fieldset>
                        <legend className="text-gm-ink text-sm font-semibold">
                            <span className="text-gm-ink-dim me-2 text-xs font-bold">
                                {t("placement.question", { index: index + 1, count: questions.length })}
                            </span>
                            {localize(question.prompt, language)}
                        </legend>
                        <div className="mt-2 flex flex-wrap gap-2">
                            {question.answers.map((answer, answerIndex) => {
                                const picked = answers[question.id] === answerIndex;
                                return (
                                    <button
                                        key={answerIndex}
                                        type="button"
                                        aria-pressed={picked}
                                        onClick={() => onAnswer(question.id, answerIndex)}
                                        className={`focus-visible:outline-gm-cyan min-h-11 cursor-pointer rounded-full border-2 px-4 text-sm font-semibold transition-colors duration-150 focus-visible:outline-2 ${
                                            picked
                                                ? "border-gm-lime-edge bg-gm-lime text-gm-void"
                                                : "border-gm-line bg-gm-deep text-gm-ink-soft hover:text-gm-ink"
                                        }`}>
                                        {localize(answer.label, language)}
                                    </button>
                                );
                            })}
                        </div>
                    </fieldset>
                </li>
            ))}
        </ol>
    );
}
