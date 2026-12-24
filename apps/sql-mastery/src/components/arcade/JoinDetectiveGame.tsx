"use client";

import { useState } from "react";

import { SqlBlock } from "~/components/learn/primitives";
import { useI18n } from "~/contexts/LanguageContext";
import { findGame } from "~/lib/arcade/games";
import { drawJoinRounds, joinQuery, type JoinKind, type JoinRound } from "~/lib/arcade/joinDetective";

import { ChoiceButton, choiceState, MiniTableView, TableView } from "./pieces";
import { RoundGame, type RoundProps } from "./RoundGame";

const KIND_LABEL: Record<JoinKind, string> = {
    INNER: "JOIN",
    LEFT: "LEFT JOIN",
    RIGHT: "RIGHT JOIN",
    FULL: "FULL JOIN",
};

function JoinRoundView({ round, revealed, resolve }: RoundProps<JoinRound>) {
    const { t } = useI18n();
    const [picked, setPicked] = useState<string | number | null>(null);
    const { pair } = round;
    const answer = round.type === "kind" ? round.kind : round.rows.length;

    const choose = (option: JoinKind | number) => {
        if (revealed) return;
        setPicked(option);
        resolve(option === answer);
    };

    // A "which join?" round hides the kind until it is over; a "how many?" round hides the rows.
    const query = joinQuery(pair, round.type === "kind" && !revealed ? "?" : round.kind);
    const showRows = round.type === "kind" || revealed;
    const resultColumns = [`${pair.leftAlias}.${pair.leftShow}`, `${pair.rightAlias}.${pair.rightShow}`];

    return (
        <div className="space-y-4">
            {/* The words speak of the left and the right table: they stay there in every language. */}
            <div className="grid gap-4 sm:grid-cols-2" dir="ltr">
                <TableView table={pair.left} />
                <TableView table={pair.right} />
            </div>
            <SqlBlock code={query} className="data-frame [overflow-wrap:anywhere] whitespace-pre-wrap" />
            {showRows && (
                <MiniTableView
                    name={t("arcade.join.rows")}
                    columns={resultColumns}
                    rows={round.rows}
                    caption={t("arcade.join.rowCount", { count: round.rows.length })}
                />
            )}
            <fieldset>
                <legend className="text-gm-ink mb-2 font-semibold">
                    {round.type === "kind" ? t("arcade.join.whichKind") : t("arcade.join.howMany")}
                </legend>
                {round.type === "kind" ? (
                    <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                        {round.options.map(option => (
                            <ChoiceButton
                                key={option}
                                state={choiceState<string | number>(option, answer, picked, revealed)}
                                disabled={revealed}
                                onClick={() => choose(option)}>
                                {KIND_LABEL[option]}
                            </ChoiceButton>
                        ))}
                    </div>
                ) : (
                    <div className="grid grid-cols-3 gap-2">
                        {round.options.map(option => (
                            <ChoiceButton
                                key={option}
                                state={choiceState<string | number>(option, answer, picked, revealed)}
                                disabled={revealed}
                                onClick={() => choose(option)}>
                                {option}
                            </ChoiceButton>
                        ))}
                    </div>
                )}
            </fieldset>
        </div>
    );
}

function Explanation({ round }: { round: JoinRound }) {
    const { t } = useI18n();
    const keyColumn = round.pair.right.columns.indexOf(round.pair.rightKey);
    const nullKey = round.pair.right.rows.some(row => row[keyColumn] === null);
    return (
        <>
            {t(`arcade.join.why.${round.kind}` as const)}
            {nullKey && ` ${t("arcade.join.whyNull")}`}
        </>
    );
}

export function JoinDetectiveGame({ onComplete }: { onComplete: (score: number) => void }) {
    return (
        <RoundGame
            game={findGame("join-detective")!}
            makeRounds={() => drawJoinRounds()}
            Round={JoinRoundView}
            explain={round => <Explanation round={round} />}
            onComplete={onComplete}
        />
    );
}
