// @vitest-environment node
import { createNodeSandboxFactory } from "@mastery/sql-engine/node";
import { describe, expect, it } from "vitest";

import { DATASETS } from "~/content";
import { CHEAT_ENTRIES, exampleFor } from "~/lib/cheatsheet/entries";
import { sqlLike } from "~/lib/cheatsheet/like";

/**
 * Every example of the cheat sheet runs on every dataset the playground offers, in the same SQLite
 * the browser uses, and shows something: an example that fails, or whose last result is empty
 * without the entry saying so, does not get in.
 */
const factory = createNodeSandboxFactory();

describe("cheat sheet examples in real SQLite", () => {
    for (const dataset of DATASETS) {
        describe(dataset.id, () => {
            for (const entry of CHEAT_ENTRIES) {
                it(entry.id, async () => {
                    const db = await factory(dataset.schema + dataset.visible);
                    try {
                        const outcome = await db.exec(exampleFor(entry, dataset.id));
                        expect(outcome.ok, outcome.ok ? "" : outcome.error).toBe(true);
                        if (!outcome.ok) return;
                        const last = outcome.results[outcome.results.length - 1];
                        expect(last, "the example shows no result").toBeDefined();
                        if (!entry.emptyOk) expect(last!.rows.length, "the last result is empty").toBeGreaterThan(0);
                        if (entry.writes) expect(outcome.changes + outcome.results.length).toBeGreaterThan(0);
                    } finally {
                        await db.close();
                    }
                });
            }
        });
    }
});

describe("the LIKE tester", () => {
    const names = [
        "Super Comet",
        "Mega Super Kart",
        "Kart Rally 64",
        "pixel puzzle",
        "a_b",
        "50% off",
        "Ärger",
        "ärger",
        "",
    ];
    const patterns = ["S%", "%super%", "%t", "_e%", "%r_", "%", "_", "a\\_b", "%64", "%\\%%", "ä%", "Ä%", "%a_b%", ""];

    it("matches exactly what SQLite's LIKE matches", async () => {
        const db = await factory("CREATE TABLE t (name TEXT);");
        try {
            const values = names.map(name => `('${name.replaceAll("'", "''")}')`).join(", ");
            await db.exec(`INSERT INTO t (name) VALUES ${values};`);
            for (const pattern of patterns) {
                const outcome = await db.exec(`SELECT name FROM t WHERE name LIKE '${pattern}' ORDER BY rowid;`);
                expect(outcome.ok).toBe(true);
                if (!outcome.ok) return;
                const sqlite = outcome.results[0]?.rows.map(row => String(row[0])) ?? [];
                expect(
                    names.filter(name => sqlLike(name, pattern)),
                    pattern,
                ).toEqual(sqlite);
            }
        } finally {
            await db.close();
        }
    });
});
