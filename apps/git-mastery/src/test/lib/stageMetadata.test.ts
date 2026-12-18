import { readdirSync, readFileSync } from "node:fs";
import { resolve } from "node:path";

import { describe, expect, it } from "vitest";

import { allStages } from "~/levels";
import { stageMetadata } from "~/lib/stageMetadata";

const appDir = resolve(__dirname, "../../app");

describe("stage page metadata", () => {
    const ids = Object.values(allStages).map(stage => stage.id.toLowerCase());

    it("gives every stage its own title and a canonical link to itself", () => {
        const titles = new Set<string>();
        for (const id of ids) {
            const meta = stageMetadata(id);
            expect(meta.alternates?.canonical, id).toBe(`/${id}`);
            expect(String(meta.title), id).not.toMatch(/^Level /);
            titles.add(String(meta.title));
        }
        expect(titles.size).toBe(ids.length);
    });

    // A stage page skips the [level] layout, so it has to bring its metadata along (otherwise it
    // inherits the home page's canonical link and Google treats it as a copy of the home page).
    it("is used by every stage's own page", () => {
        for (const id of ids) {
            const source = readFileSync(resolve(appDir, id, "page.tsx"), "utf8");
            expect(source, id).toContain(`stageMetadata("${id}")`);
        }
        expect(readdirSync(appDir)).toEqual(expect.arrayContaining(ids));
    });
});
