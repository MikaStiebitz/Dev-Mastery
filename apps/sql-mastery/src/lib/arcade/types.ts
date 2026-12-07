import type { Localized } from "~/content";

/**
 * Shapes shared by the arcade's games. Every puzzle is plain data so a test can run it through real
 * SQLite (test/arcade.test.ts): a puzzle whose answer SQLite disagrees with never ships.
 */

export type Cell = string | number | null;

/** A table small enough to read at a glance, shown next to a puzzle and seeded into SQLite by the tests. */
export interface MiniTable {
    name: string;
    columns: readonly string[];
    rows: readonly (readonly Cell[])[];
}

/** SQL that creates and fills a mini table. Columns carry no type, so every value keeps its own. */
export function tableSeed(table: MiniTable): string {
    const literal = (value: Cell) =>
        value === null ? "NULL" : typeof value === "number" ? String(value) : `'${value.replace(/'/g, "''")}'`;
    const create = `CREATE TABLE ${table.name} (${table.columns.join(", ")});`;
    if (table.rows.length === 0) return create;
    const values = table.rows.map(row => `(${row.map(literal).join(", ")})`).join(", ");
    return `${create}\nINSERT INTO ${table.name} VALUES ${values};`;
}

export type { Localized };
