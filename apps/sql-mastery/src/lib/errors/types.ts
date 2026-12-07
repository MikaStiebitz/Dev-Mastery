/**
 * The error finder's content model.
 *
 * Everything language-independent lives here: the query that goes wrong, what SQLite says (or
 * does), the query that works, and where to practise. The prose comes from
 * `~/translations/errorFinder`, keyed by `slug`, so a missing translation fails the parity test.
 * `entries.ts` is checked against the real SQLite build by `test/errorFinder.test.ts`.
 */

/** The groups on the index page, in display order. */
export const ERROR_CATEGORIES = ["names", "syntax", "joins", "groups", "nulls", "writes", "dialects"] as const;
export type ErrorCategory = (typeof ERROR_CATEGORIES)[number];

/** Datasets the examples run on (ids of the courses' datasets). */
export type ErrorDataset = "byte-shop" | "byte-shop-ledger";

/**
 * What a script shows when SQLite does not complain: one value, a table of rows × columns, or how
 * many rows a write changed. The test computes this from the real engine and compares.
 */
export type ErrorOutcome = { value: string } | { rows: number; cols: number } | { changes: number };

export interface ErrorEntry {
    slug: string;
    category: ErrorCategory;
    /** "error": SQLite stops with a message. "silent": it runs and quietly does the wrong thing. */
    kind: "error" | "silent";
    dataset: ErrorDataset;
    /** The script that goes wrong, as a reader would have typed it. */
    failing: string;
    /** The same intent, written so that it works. */
    fixed: string;
    /** SQLite's message for `failing`, verbatim (kind "error"). */
    message?: string;
    /** What `failing` returns although the reader wanted something else (kind "silent"). */
    bad?: ErrorOutcome;
    /** What `fixed` returns (kind "silent"). */
    good?: ErrorOutcome;
    /**
     * A level that makes the reader write the fix, or "playground" when only free trying helps.
     * Left out when neither fits.
     */
    practice?: string | "playground";
    /** Language-independent search words: other messages with the same cause, other databases' words. */
    terms?: string[];
    /** Slugs of entries that are often the next stop. */
    related: string[];
}
