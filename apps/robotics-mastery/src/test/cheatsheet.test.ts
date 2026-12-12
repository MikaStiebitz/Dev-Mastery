import { validateCheatSheet } from "@mastery/app/cheatsheet";
import { describe, expect, it } from "vitest";

import { CHEAT_GROUPS } from "~/content/cheatsheet";

describe("the robotics formula sheet", () => {
    it("is sound: slugs, both languages, at least one example per entry", () => {
        expect(validateCheatSheet(CHEAT_GROUPS)).toEqual([]);
    });
});
