import type { ExecOutcome } from "@mastery/sql-engine";

import type { ErrorOutcome } from "./types";

/** What a finished script amounts to: its last result table, or else how many rows it changed. */
export function outcomeOf(outcome: ExecOutcome): ErrorOutcome | undefined {
    if (!outcome.ok) return undefined;
    const last = outcome.results[outcome.results.length - 1];
    if (!last) return { changes: outcome.changes };
    const cols = last.columns.length;
    if (last.rows.length === 1 && cols === 1) return { value: last.display[0]![0]! };
    return { rows: last.rows.length, cols };
}
