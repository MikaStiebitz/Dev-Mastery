import { beforeEach, describe, expect, it, vi } from "vitest";

import * as code from "../src/code";
import { SUPPORTER_PUBLIC_KEY } from "../src/publicKey";
import { createNudgeStore, freshState, isNudgeDue, MIN_COMPLETED_LEVELS } from "../src/nudge";
import { createSupporterStore } from "../src/store";

beforeEach(() => {
    localStorage.clear();
    vi.restoreAllMocks();
});

describe("one key for every app", () => {
    it("has a public key, so a code from the maintainer works in each Mastery app", () => {
        expect(code.supporterCodesConfigured()).toBe(true);
        expect(SUPPORTER_PUBLIC_KEY).toMatch(/^[A-Za-z0-9_-]{43}$/);
    });
});

describe("a supporter store is bound to its own key", () => {
    it("keeps two apps apart", async () => {
        vi.spyOn(code, "verifySupporterCode").mockResolvedValue({ ok: true, payload: { v: 1 } });
        const a = createSupporterStore({ key: "a-supporter", event: "a-change" });
        const b = createSupporterStore({ key: "b-supporter", event: "b-change" });
        await a.redeemSupporterCode("GM1.x.y");
        expect(a.readSupporter()).not.toBeNull();
        expect(b.readSupporter()).toBeNull();
        a.forgetSupporter();
        expect(a.readSupporter()).toBeNull();
    });
});

describe("a nudge store is bound to its own key", () => {
    it("starts the clock once and keeps the apps apart", () => {
        const a = createNudgeStore({ key: "a-nudge", event: "a-nudge-change" });
        const b = createNudgeStore({ key: "b-nudge", event: "b-nudge-change" });
        a.ensureFirstSeen(new Date("2026-12-01T10:00:00Z"));
        expect(localStorage.getItem("a-nudge")).not.toBeNull();
        expect(localStorage.getItem("b-nudge")).toBeNull();
        expect(a.readNudgeState().shown).toBe(0);
        expect(b.readNudgeState().shown).toBe(0);
    });

    it("keeps the schedule rules of the ask in one place", () => {
        const now = new Date("2026-12-04T10:00:00Z");
        const old = freshState(new Date(now.getTime() - 24 * 60 * 60 * 1000));
        const input = { completedLevels: MIN_COMPLETED_LEVELS, isSupporter: false, inClass: false, state: old, now };
        expect(isNudgeDue(input)).toBe(true);
        expect(isNudgeDue({ ...input, isSupporter: true })).toBe(false);
        expect(isNudgeDue({ ...input, inClass: true })).toBe(false);
        expect(isNudgeDue({ ...input, completedLevels: MIN_COMPLETED_LEVELS - 1 })).toBe(false);
    });
});
