"use client";

import { AlertTriangle, Bug } from "lucide-react";
import { useState } from "react";

import { RichText } from "~/components/RichText";
import { useI18n } from "~/contexts/LanguageContext";
import { bugWords, drawBugRounds, type BugPuzzle } from "~/lib/arcade/bugHunt";
import { findGame } from "~/lib/arcade/games";

import { RoundGame, type RoundProps } from "./RoundGame";

/** Wrong taps allowed per round; one more ends it. */
const MAX_MISTAKES = 2;

function BugRoundView({ round, revealed, resolve }: RoundProps<BugPuzzle>) {
    const { t, pick } = useI18n();
    const [missed, setMissed] = useState<number[]>([]);
    const [found, setFound] = useState(false);
    const words = bugWords(round);
    const left = MAX_MISTAKES + 1 - missed.length;

    const tap = (index: number) => {
        if (revealed || missed.includes(index)) return;
        if (words[index]!.bug) {
            setFound(true);
            resolve(true, missed.length);
            return;
        }
        const next = [...missed, index];
        setMissed(next);
        if (next.length > MAX_MISTAKES) resolve(false);
    };

    return (
        <div className="space-y-4">
            <div className="border-gm-rule grid gap-x-5 gap-y-1 border-b pb-4 sm:grid-cols-[5rem_minmax(0,1fr)]">
                <p className="text-gm-ink-dim [font-family:var(--font-code)] text-xs font-semibold sm:pt-1">
                    {t("arcade.bug.task")}
                </p>
                <p className="text-gm-ink text-base font-semibold">{pick(round.task)}</p>
            </div>

            <div>
                <p className="sheet-caption mb-1">{revealed ? t("arcade.bug.query") : t("arcade.bug.tap")}</p>
                <p
                    dir="ltr"
                    className="bg-gm-void data-frame flex flex-wrap gap-x-1 gap-y-1.5 p-3 [font-family:var(--font-code)] text-[0.875rem]">
                    {words.map((word, index) => {
                        const wrongTap = missed.includes(index);
                        const showBug = word.bug && revealed;
                        const tone = showBug
                            ? found
                                ? "border-gm-lime-edge bg-gm-lime text-gm-void"
                                : "border-gm-coral-edge bg-gm-coral text-gm-void"
                            : wrongTap
                              ? "border-gm-coral text-gm-ink-dim line-through"
                              : "border-transparent text-gm-ink hover:border-gm-cyan hover:bg-gm-night";
                        return (
                            <button
                                key={index}
                                type="button"
                                onClick={() => tap(index)}
                                disabled={revealed || wrongTap}
                                aria-label={t("arcade.bug.word", { index: index + 1, word: word.text })}
                                data-testid={word.bug ? "bug-word" : "word"}
                                className={`focus-visible:outline-gm-cyan min-h-11 min-w-8 cursor-pointer rounded-md border-2 px-1.5 py-0.5 transition-colors duration-150 focus-visible:outline-3 focus-visible:outline-offset-1 disabled:cursor-default motion-reduce:transition-none ${tone}`}>
                                {word.text}
                            </button>
                        );
                    })}
                </p>
                {!revealed && missed.length > 0 && (
                    <p className="text-gm-coral mt-2 text-sm" aria-live="polite">
                        {left === 1 ? t("arcade.bug.wrongTapOne") : t("arcade.bug.wrongTap", { left })}
                    </p>
                )}
            </div>

            {revealed && (
                <div className="flex flex-wrap items-center gap-2 text-sm">
                    <span className="border-gm-line text-gm-ink-soft inline-flex items-center gap-1.5 rounded-full border-2 px-3 py-1 text-xs font-bold">
                        {round.kind === "error" ? (
                            <AlertTriangle className="text-gm-coral h-3.5 w-3.5" aria-hidden="true" />
                        ) : (
                            <Bug className="text-gm-cyan h-3.5 w-3.5" aria-hidden="true" />
                        )}
                        {round.kind === "error" ? t("arcade.bug.kind.error") : t("arcade.bug.kind.logic")}
                    </span>
                    <span className="text-gm-lime [font-family:var(--font-code)] font-semibold">
                        {t("arcade.bug.fix", { fix: words.find(word => word.bug)?.fix ?? "" })}
                    </span>
                </div>
            )}
        </div>
    );
}

export function BugHuntGame({ onComplete }: { onComplete: (score: number) => void }) {
    const { pick } = useI18n();
    return (
        <RoundGame
            game={findGame("bug-hunt")!}
            makeRounds={() => drawBugRounds()}
            Round={BugRoundView}
            explain={round => <RichText text={pick(round.why)} />}
            onComplete={onComplete}
        />
    );
}
