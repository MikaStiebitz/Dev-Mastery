"use client";

import { useState } from "react";

import { SqlBlock } from "~/components/learn/primitives";
import { RichText } from "~/components/RichText";
import { useI18n } from "~/contexts/LanguageContext";
import { findGame } from "~/lib/arcade/games";
import { drawResultRounds, type ResultRound } from "~/lib/arcade/resultGuess";

import { ChoiceButton, choiceState, TableView } from "./pieces";
import { RoundGame, type RoundProps } from "./RoundGame";

function ResultRoundView({ round, revealed, resolve }: RoundProps<ResultRound>) {
    const { t } = useI18n();
    const [picked, setPicked] = useState<string | null>(null);
    const { puzzle } = round;

    const choose = (option: string) => {
        if (revealed) return;
        setPicked(option);
        resolve(option === puzzle.answer);
    };

    return (
        <div className="space-y-4">
            {puzzle.tables.length > 0 ? (
                <div className="flex flex-wrap gap-4">
                    {puzzle.tables.map(table => (
                        <TableView key={table.name} table={table} />
                    ))}
                </div>
            ) : (
                <p className="text-gm-ink-dim text-sm">{t("arcade.guess.noTable")}</p>
            )}
            {/* Wrapped, not scrolled: with the clock running nobody should have to scroll to read it. */}
            <SqlBlock code={puzzle.query} className="data-frame [overflow-wrap:anywhere] whitespace-pre-wrap" />
            <fieldset>
                <legend className="text-gm-ink mb-2 font-semibold">{t("arcade.guess.question")}</legend>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                    {round.options.map(option => (
                        <ChoiceButton
                            key={option}
                            state={choiceState(option, puzzle.answer, picked, revealed)}
                            disabled={revealed}
                            onClick={() => choose(option)}>
                            {option === "NULL" ? <span className="italic">NULL</span> : option}
                        </ChoiceButton>
                    ))}
                </div>
            </fieldset>
        </div>
    );
}

export function ResultGuessGame({ onComplete }: { onComplete: (score: number) => void }) {
    const { pick } = useI18n();
    return (
        <RoundGame
            game={findGame("result-guess")!}
            makeRounds={() => drawResultRounds()}
            Round={ResultRoundView}
            explain={round => <RichText text={pick(round.puzzle.why)} />}
            onComplete={onComplete}
        />
    );
}
