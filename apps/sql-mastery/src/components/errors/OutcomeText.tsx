"use client";

import type { ErrorOutcome } from "~/lib/errors/types";

import { useErrorText } from "./useErrorText";

/** One line that says what a script returned: a value, a table's size, or the rows it changed. */
export function OutcomeText({ outcome }: { outcome: ErrorOutcome }) {
    const { text } = useErrorText();
    if ("value" in outcome) return <>{text("finder.outcome.value", { value: outcome.value })}</>;
    if ("changes" in outcome) {
        return (
            <>
                {outcome.changes === 1
                    ? text("finder.outcome.oneChange")
                    : text("finder.outcome.changes", { count: outcome.changes })}
            </>
        );
    }
    if (outcome.rows === 0) return <>{text("finder.outcome.noRows")}</>;
    // One row of one column is a value (`outcomeOf`), so this row always has several columns
    if (outcome.rows === 1) return <>{text("finder.outcome.oneRow", { cols: outcome.cols })}</>;
    if (outcome.cols === 1) return <>{text("finder.outcome.rowsOneCol", { rows: outcome.rows })}</>;
    return <>{text("finder.outcome.rows", { rows: outcome.rows, cols: outcome.cols })}</>;
}
