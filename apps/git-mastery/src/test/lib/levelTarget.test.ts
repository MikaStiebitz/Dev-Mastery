import { describe, expect, it } from "vitest";

import { resolveLevelTarget } from "~/lib/levelTarget";
import { LevelManager } from "~/models/LevelManager";

const levelManager = new LevelManager();
const exists = (stage: string, level: number) => Boolean(levelManager.getLevel(stage, level));

describe("resolveLevelTarget", () => {
    it("keeps a link that already uses the stage key", () => {
        expect(resolveLevelTarget("TeamWork", "2", exists)).toEqual({ stage: "TeamWork", level: 2 });
    });

    it("turns a lowercase stage id into the key progress is stored under", () => {
        expect(resolveLevelTarget("teamwork", "2", exists)).toEqual({ stage: "TeamWork", level: 2 });
        expect(resolveLevelTarget("intro", "1", exists)).toEqual({ stage: "Intro", level: 1 });
        expect(resolveLevelTarget("INTRO", "1", exists)).toEqual({ stage: "Intro", level: 1 });
    });

    it("is null without both parameters", () => {
        expect(resolveLevelTarget(null, null, exists)).toBeNull();
        expect(resolveLevelTarget("Intro", null, exists)).toBeNull();
        expect(resolveLevelTarget(null, "1", exists)).toBeNull();
        expect(resolveLevelTarget("", "1", exists)).toBeNull();
    });

    it("is null for a level or a stage that does not exist", () => {
        expect(resolveLevelTarget("Intro", "99", exists)).toBeNull();
        expect(resolveLevelTarget("Intro", "0", exists)).toBeNull();
        expect(resolveLevelTarget("nope", "1", exists)).toBeNull();
    });

    it("is null for a level that is not a whole number", () => {
        expect(resolveLevelTarget("Intro", "abc", exists)).toBeNull();
        expect(resolveLevelTarget("Intro", "1.5", exists)).toBeNull();
        expect(resolveLevelTarget("Intro", "-1", exists)).toBeNull();
        expect(resolveLevelTarget("Intro", "2x", exists)).toBeNull();
    });
});
