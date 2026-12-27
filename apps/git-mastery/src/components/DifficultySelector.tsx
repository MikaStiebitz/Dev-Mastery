"use client";

import type { QuizResult } from "@mastery/app/quiz";
import { QuizRunner, QuizStartButton, QuizSummary, quizLength } from "@mastery/app/PlacementQuiz";
import { createAppTranslator } from "@mastery/app/strings";
import { useState, useEffect, type KeyboardEvent } from "react";
import { Button } from "~/components/ui/button";
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogDescription,
    DialogFooter,
} from "~/components/ui/dialog";
import { Check, Circle, Settings } from "lucide-react";
import { useGameContext } from "~/contexts/GameContext";
import { useLanguage } from "~/contexts/LanguageContext";
import { difficulties } from "~/config/difficulties";
import { GIT_PLACEMENT_QUIZ } from "~/config/placementQuiz";
import { allStages } from "~/levels";
import { textDirection } from "~/lib/languages";
import type { DifficultyLevel } from "~/types";

interface DifficultySelectorProps {
    isOpen: boolean;
    onClose: () => void;
    isInitialSelection?: boolean;
}

export function DifficultySelector({ isOpen, onClose, isInitialSelection = false }: DifficultySelectorProps) {
    const { currentDifficulty, setCurrentDifficulty } = useGameContext();
    const { t, language } = useLanguage();
    const [selectedDifficulty, setSelectedDifficulty] = useState<DifficultyLevel>(currentDifficulty);
    // The optional one-minute quiz on the first visit (`@mastery/app/PlacementQuiz`): its result
    // preselects the difficulty, the learner still confirms (or picks another).
    const quizT = createAppTranslator(language);
    const [quizRunning, setQuizRunning] = useState(false);
    const [quizRun, setQuizRun] = useState(0);
    const [quiz, setQuiz] = useState<{ result: QuizResult; timedOut: boolean } | null>(null);

    // Updates selectedDifficulty whenever currentDifficulty changes
    useEffect(() => {
        setSelectedDifficulty(currentDifficulty);
    }, [currentDifficulty]);

    const handleConfirm = () => {
        setCurrentDifficulty(selectedDifficulty);
        onClose();
    };

    // Arrow keys move through the options the way a real radio group does: selection and
    // focus travel together, and the group stays a single tab stop.
    const handleOptionKeyDown = (event: KeyboardEvent<HTMLButtonElement>, index: number) => {
        const forward = event.key === "ArrowRight" || event.key === "ArrowDown";
        const backward = event.key === "ArrowLeft" || event.key === "ArrowUp";
        if (!forward && !backward) return;

        event.preventDefault();
        const nextIndex = (index + (forward ? 1 : -1) + difficulties.length) % difficulties.length;
        const nextDifficulty = difficulties[nextIndex];
        if (!nextDifficulty) return;

        setSelectedDifficulty(nextDifficulty.id);
        const options = event.currentTarget.parentElement?.children;
        (options?.[nextIndex] as HTMLElement | undefined)?.focus();
    };

    // The three options are one choice, so the selected card carries three signals at once:
    // a lime border, a lime tint and a filled check. Colour never decides on its own.
    const optionClasses = (isSelected: boolean) =>
        isSelected
            ? "border-gm-lime bg-gm-lime/10 shadow-[0_4px_0_var(--color-gm-lime-edge)]"
            : "border-gm-line hover:border-gm-grape-hi";

    return (
        <Dialog open={isOpen} onOpenChange={() => !isInitialSelection && onClose()}>
            <DialogContent
                dir={textDirection(language)}
                className="sm:max-w-3xl"
                onPointerDownOutside={e => isInitialSelection && e.preventDefault()}
                onEscapeKeyDown={e => isInitialSelection && e.preventDefault()}
                showClose={!isInitialSelection}>
                <DialogHeader>
                    {isInitialSelection && (
                        <p className="gm-chip bg-gm-grape text-gm-ink self-start">{t("difficulty.firstTime")}</p>
                    )}
                    <DialogTitle className="flex items-center gap-2">
                        <Settings className="text-gm-grape-hi h-5 w-5 shrink-0 sm:h-6 sm:w-6" aria-hidden="true" />
                        {isInitialSelection ? t("difficulty.welcomeTitle") : t("difficulty.changeTitle")}
                    </DialogTitle>
                    <DialogDescription>
                        {isInitialSelection ? t("difficulty.welcomeDescription") : t("difficulty.changeDescription")}
                    </DialogDescription>
                </DialogHeader>

                {isInitialSelection && !quizRunning && !quiz && (
                    <div className="mt-5">
                        <QuizStartButton
                            count={quizLength(GIT_PLACEMENT_QUIZ)}
                            t={quizT}
                            onClick={() => setQuizRunning(true)}
                        />
                    </div>
                )}
                {quizRunning && (
                    <QuizRunner
                        key={quizRun}
                        bank={GIT_PLACEMENT_QUIZ}
                        language={language}
                        t={quizT}
                        onCancel={() => setQuizRunning(false)}
                        onDone={(result, timedOut) => {
                            setQuizRunning(false);
                            setQuiz({ result, timedOut });
                            setSelectedDifficulty(result.tier);
                        }}
                    />
                )}
                {quiz && (
                    <div>
                        <QuizSummary result={quiz.result} language={language} t={quizT} timedOut={quiz.timedOut} />
                        <p className="text-gm-lime mt-4 text-sm font-semibold">
                            {quizT("placement.result", { tier: t(`difficulty.${quiz.result.tier}`) })}
                        </p>
                        <button
                            type="button"
                            onClick={() => {
                                setQuiz(null);
                                setQuizRun(current => current + 1);
                                setQuizRunning(true);
                            }}
                            className="text-gm-cyan hover:text-gm-ink focus-visible:outline-gm-cyan min-h-11 cursor-pointer text-sm underline underline-offset-4 focus-visible:outline-2">
                            {quizT("quiz.retake")}
                        </button>
                    </div>
                )}

                <div
                    hidden={quizRunning}
                    role="radiogroup"
                    aria-label={t("difficulty.selectTitle")}
                    className="mt-5 grid grid-cols-1 gap-3 sm:gap-4 md:grid-cols-3">
                    {difficulties.map((diff, index) => {
                        const isSelected = selectedDifficulty === diff.id;

                        return (
                            <button
                                key={diff.id}
                                type="button"
                                role="radio"
                                aria-checked={isSelected}
                                tabIndex={isSelected ? 0 : -1}
                                onKeyDown={event => handleOptionKeyDown(event, index)}
                                onClick={() => setSelectedDifficulty(diff.id)}
                                // Below `md` the three are compact rows, so all of them and the start button
                                // fit on a phone; only the chosen one lists its topics there.
                                className={`gm-inset focus-visible:outline-gm-cyan grid cursor-pointer grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-x-3 gap-y-0.5 p-3 text-start transition-[border-color,background-color,box-shadow] duration-200 ease-[var(--ease-out-expo)] focus-visible:outline-3 focus-visible:outline-offset-2 md:flex md:flex-col md:items-stretch md:gap-3 md:p-4 ${optionClasses(
                                    isSelected,
                                )}`}>
                                <div className="contents md:flex md:items-center md:justify-between md:gap-2">
                                    <span
                                        className="col-start-1 row-span-2 row-start-1 text-3xl leading-none sm:text-4xl"
                                        aria-hidden="true">
                                        {diff.icon}
                                    </span>
                                    {isSelected ? (
                                        <span className="border-gm-lime-edge bg-gm-lime text-gm-void col-start-3 row-span-2 row-start-1 inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full border-2">
                                            <Check className="h-4 w-4" aria-hidden="true" />
                                        </span>
                                    ) : (
                                        <Circle
                                            className="text-gm-ink-dim col-start-3 row-span-2 row-start-1 h-7 w-7 shrink-0"
                                            aria-hidden="true"
                                        />
                                    )}
                                </div>

                                <h3 className="text-gm-ink col-start-2 row-start-1 text-lg font-bold [overflow-wrap:anywhere] sm:[overflow-wrap:normal]">
                                    {t(`difficulty.${diff.id}`)}
                                </h3>

                                <p className="text-gm-ink-soft col-start-2 row-start-2 text-sm leading-snug md:leading-relaxed">
                                    {t(`difficulty.${diff.id}.description`)}
                                </p>

                                <div
                                    className={`col-span-3 mt-2 flex flex-1 flex-col gap-2 md:mt-0 ${
                                        isSelected ? "" : "max-md:hidden"
                                    }`}>
                                    <p className="text-gm-ink-dim text-xs font-semibold">
                                        {t("difficulty.topicsCovered")}:
                                    </p>
                                    <div className="flex flex-wrap content-start gap-1.5">
                                        {diff.stages.map(stage => (
                                            <span
                                                key={stage}
                                                className="gm-chip border-gm-line bg-gm-deep text-gm-ink-soft">
                                                {t(allStages[stage as keyof typeof allStages]?.name ?? stage)}
                                            </span>
                                        ))}
                                    </div>
                                </div>

                                <p className="text-gm-ink-dim text-xs max-md:hidden">
                                    {t("difficulty.maxPoints")}: <span className="text-gm-gold">{diff.maxPoints}</span>
                                </p>
                            </button>
                        );
                    })}
                </div>

                {/* On a phone the confirm button stays in reach while the choices above it scroll. */}
                <DialogFooter
                    hidden={quizRunning}
                    className="bg-gm-night max-sm:sticky max-sm:-bottom-5 max-sm:-mx-5 max-sm:-mb-5 max-sm:px-5 max-sm:pt-3 max-sm:pb-5">
                    {!isInitialSelection && (
                        <Button variant="outline" onClick={onClose} className="w-full sm:w-auto">
                            {t("difficulty.cancel")}
                        </Button>
                    )}
                    <Button onClick={handleConfirm} className="w-full sm:w-auto">
                        {isInitialSelection ? t("difficulty.startLearning") : t("difficulty.applyChanges")}
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}
