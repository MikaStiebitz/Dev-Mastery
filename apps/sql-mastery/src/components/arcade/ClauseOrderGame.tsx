"use client";

import { useState } from "react";

import { Sql } from "~/components/learn/primitives";
import { useI18n } from "~/contexts/LanguageContext";
import { drawClauseRounds, type ClauseRound } from "~/lib/arcade/clauseOrder";
import { findGame } from "~/lib/arcade/games";

import { RoundGame, type RoundProps } from "./RoundGame";

/** Wrong taps allowed per round; one more ends it. */
const MAX_MISTAKES = 3;

function ClauseRoundView({ round, revealed, resolve }: RoundProps<ClauseRound>) {
    const { t } = useI18n();
    const [placed, setPlaced] = useState<string[]>([]);
    const [mistakes, setMistakes] = useState(0);
    const [wrongTap, setWrongTap] = useState<string | null>(null);
    const [notice, setNotice] = useState("");

    const tap = (clause: string) => {
        if (revealed) return;
        if (clause === round.answer[placed.length]) {
            const next = [...placed, clause];
            setPlaced(next);
            setWrongTap(null);
            setNotice("");
            if (next.length === round.answer.length) resolve(true, mistakes);
            return;
        }
        const count = mistakes + 1;
        setMistakes(count);
        setWrongTap(clause);
        if (count > MAX_MISTAKES) {
            resolve(false);
            return;
        }
        const left = MAX_MISTAKES + 1 - count;
        setNotice(left === 1 ? t("arcade.clause.wrongTapOne") : t("arcade.clause.wrongTap", { left }));
    };

    // After the round the slots show the whole answer; the clauses the player had not placed yet are dimmed.
    const slots = revealed ? round.answer : placed;
    const logical = round.mode === "logical";

    return (
        <div className="space-y-4">
            <div>
                <p
                    className={`inline-flex rounded-full border-2 px-3 py-1 text-xs font-bold ${
                        logical ? "border-gm-grape-hi text-gm-grape-hi" : "border-gm-cyan text-gm-cyan"
                    }`}>
                    {logical ? t("arcade.clause.logical") : t("arcade.clause.written")}
                </p>
                <p className="text-gm-ink-soft mt-2 text-sm">
                    {logical ? t("arcade.clause.logicalHint") : t("arcade.clause.writtenHint")}
                </p>
            </div>

            <section aria-label={t("arcade.clause.slots")}>
                <p className="sheet-caption mb-1">{t("arcade.clause.slots")}</p>
                <ol className="data-frame divide-gm-rule divide-y">
                    {round.answer.map((_, index) => {
                        const clause = slots[index];
                        const late = revealed && index >= placed.length;
                        return (
                            <li key={index} className="flex min-h-10 items-stretch">
                                <span className="bg-gm-gutter text-gm-ink-dim border-gm-rule flex w-9 shrink-0 items-center justify-center border-e [font-family:var(--font-code)] text-xs tabular-nums">
                                    {index + 1}
                                </span>
                                <span
                                    className={`flex min-w-0 items-center px-3 py-2 [font-family:var(--font-code)] text-[0.8125rem] [overflow-wrap:anywhere] ${
                                        late ? "opacity-60" : ""
                                    }`}>
                                    {clause ? (
                                        // One item of the row: on its own, every token would be one, without the spaces.
                                        <span dir="ltr" className="min-w-0">
                                            <Sql code={clause} />
                                        </span>
                                    ) : (
                                        <span className="text-gm-ink-dim">…</span>
                                    )}
                                </span>
                            </li>
                        );
                    })}
                </ol>
            </section>

            {!revealed && (
                <section aria-label={t("arcade.clause.pool")}>
                    <p className="sheet-caption mb-1">{t("arcade.clause.pool")}</p>
                    <ul className="flex flex-wrap gap-2">
                        {round.shuffled
                            .filter(clause => !placed.includes(clause))
                            .map(clause => (
                                <li key={clause} className="min-w-0">
                                    <button
                                        type="button"
                                        onClick={() => tap(clause)}
                                        data-testid="clause-chip"
                                        className={`focus-visible:outline-gm-cyan bg-gm-night min-h-11 max-w-full cursor-pointer rounded-[10px] border-2 px-3 py-2 text-start [font-family:var(--font-code)] text-[0.8125rem] [overflow-wrap:anywhere] shadow-[0_3px_0_var(--color-gm-line)] transition-[transform,border-color] duration-150 hover:-translate-y-0.5 focus-visible:outline-3 focus-visible:outline-offset-2 motion-reduce:transition-none motion-reduce:hover:translate-y-0 ${
                                            wrongTap === clause
                                                ? "border-gm-coral"
                                                : "border-gm-line hover:border-gm-cyan"
                                        }`}>
                                        <Sql code={clause} />
                                    </button>
                                </li>
                            ))}
                    </ul>
                    <p className="text-gm-coral mt-2 min-h-5 text-sm" aria-live="polite">
                        {notice}
                    </p>
                </section>
            )}
        </div>
    );
}

function explain(round: ClauseRound, t: ReturnType<typeof useI18n>["t"]) {
    return round.mode === "logical" ? t("arcade.clause.why.logical") : t("arcade.clause.why.written");
}

export function ClauseOrderGame({ onComplete }: { onComplete: (score: number) => void }) {
    const { t } = useI18n();
    return (
        <RoundGame
            game={findGame("clause-order")!}
            makeRounds={() => drawClauseRounds()}
            Round={ClauseRoundView}
            explain={round => explain(round, t)}
            onComplete={onComplete}
        />
    );
}
