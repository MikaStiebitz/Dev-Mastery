// @vitest-environment node
import { createNodeSandboxFactory } from "@mastery/sql-engine/node";
import { describe, expect, it } from "vitest";

import { findDataset } from "~/content";
import { ERROR_ENTRIES } from "~/lib/errors/entries";
import { outcomeOf } from "~/lib/errors/outcome";

const factory = createNodeSandboxFactory();

async function run(entry: (typeof ERROR_ENTRIES)[number], sql: string) {
    const dataset = findDataset(entry.dataset)!;
    const db = await factory(dataset.schema + dataset.visible);
    try {
        return await db.exec(sql);
    } finally {
        await db.close();
    }
}

describe("entries against real SQLite", () => {
    for (const entry of ERROR_ENTRIES) {
        it(entry.slug, async () => {
            const bad = await run(entry, entry.failing);
            const good = await run(entry, entry.fixed);
            expect(good.ok, `fixed: ${!good.ok ? good.error : ""}`).toBe(true);
            if (entry.kind === "error") {
                expect(bad.ok).toBe(false);
                if (!bad.ok) expect(bad.error).toBe(entry.message);
            } else {
                expect(bad.ok).toBe(true);
                expect(outcomeOf(bad)).toEqual(entry.bad);
                expect(outcomeOf(good)).toEqual(entry.good);
            }
        });
    }
});
