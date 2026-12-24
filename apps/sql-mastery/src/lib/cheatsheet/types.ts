import type { Localized } from "~/content/types";
import type { JoinType } from "~/lib/learn/joins";

/**
 * The SQL cheat sheet ("Spickzettel"): every statement, clause and function a learner looks up,
 * each with a short explanation and an example that runs on the shop's data. The full page lives at
 * /cheatsheet/, a compact copy sits in the playground next to the editor.
 *
 * Prose is inline `{ en, de }` like the arcade's content; the interface strings are in
 * translations/cheatsheet.ts. test/cheatsheetData.test.ts runs every example on every dataset in
 * real SQLite, so an entry whose example fails or comes back empty does not get in.
 */

export const CHEAT_CATEGORIES = [
    "basics",
    "filter",
    "null",
    "aggregate",
    "joins",
    "subqueries",
    "sets",
    "window",
    "conditional",
    "text",
    "numbers",
    "dates",
    "json",
    "change",
    "tables",
] as const;

export type CheatCategory = (typeof CHEAT_CATEGORIES)[number];

/** The ids of the playground's datasets (content/byteShop.ts, content/byteShopLedger.ts). */
export type DatasetId = "byte-shop" | "byte-shop-ledger";

/** A drawing that explains an entry better than words. Each kind is a component in components/cheatsheet/visuals. */
export type CheatVisual =
    | { kind: "clauseOrder" }
    | { kind: "join"; join: JoinType }
    | { kind: "antiJoin" }
    | { kind: "set"; op: "union" | "unionAll" | "intersect" | "except" }
    | { kind: "nullLogic" }
    | { kind: "groupVsWindow" }
    | { kind: "like" }
    | { kind: "frame" };

export interface CheatEntry {
    /** Slug: the anchor on /cheatsheet/ (`#left-join`) and the key in tests. */
    id: string;
    category: CheatCategory;
    /** How it is written in SQL, shown in mono: `LEFT JOIN`, `COALESCE()`. */
    name: string;
    /** What it does, in words: "Keep every row of the left table". */
    title: Localized;
    /** One line for the list. Inline code in backticks. */
    summary: Localized;
    /**
     * The general form. `{hole}` marks a part to fill in; the hole's word comes from
     * `cheat.hole.<hole>` in the translations. `{note.x}` is a word inside a comment, `cheat.note.x`.
     * Several forms go on lines of their own.
     */
    syntax: string;
    /** Two to four plain sentences: what it does and when to use it. Backticks for code. */
    explain: Localized;
    /** A trap, a difference to other databases, or a trick. */
    tip?: Localized;
    /** Runs on every dataset unless `variants` gives another script for one. */
    example: string;
    variants?: Partial<Record<DatasetId, string>>;
    visual?: CheatVisual;
    /** Ids of entries worth reading next. */
    related?: readonly string[];
    /** Extra search words (synonyms, other databases' names), in any language. */
    terms?: readonly string[];
    /** The example changes data or tables: the page runs it on a copy and says so. */
    writes?: boolean;
    /** The example's last result may have no rows (it shows that something finds nothing). */
    emptyOk?: boolean;
}
