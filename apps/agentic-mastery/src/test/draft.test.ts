import { describe, expect, it } from "vitest";

import { findLevelContent } from "~/content";
import { clearDraft, DRAFT_MAX_LENGTH, draftKey, readDraft, writeDraft } from "~/lib/draft";
import { GRADED_LENGTH, gradeRewrite } from "~/lib/rubric";

function memoryStorage() {
    const data = new Map<string, string>();
    return {
        data,
        getItem: (key: string) => data.get(key) ?? null,
        setItem: (key: string, value: string) => void data.set(key, value),
        removeItem: (key: string) => void data.delete(key),
    };
}

describe("the rewrite draft", () => {
    it("survives a reload: what was written is read back, per level", () => {
        const storage = memoryStorage();
        writeDraft("rewrite-summary", "Fasse den Bericht unten zusammen.\nZweite Zeile.", storage);
        writeDraft("rewrite-bug-report", "My script crashes.", storage);
        expect(readDraft("rewrite-summary", storage)).toBe("Fasse den Bericht unten zusammen.\nZweite Zeile.");
        expect(readDraft("rewrite-bug-report", storage)).toBe("My script crashes.");
        expect(readDraft("subagent-brief-rewrite", storage)).toBe("");
        expect([...storage.data.keys()]).toContain(draftKey("rewrite-summary"));
    });

    it("is gone once the text is emptied or the level is solved", () => {
        const storage = memoryStorage();
        writeDraft("rewrite-summary", "a draft", storage);
        writeDraft("rewrite-summary", "   ", storage);
        expect(storage.data.size).toBe(0);
        writeDraft("rewrite-summary", "a draft", storage);
        clearDraft("rewrite-summary", storage);
        expect(readDraft("rewrite-summary", storage)).toBe("");
        expect(storage.data.size).toBe(0);
    });

    it("does not keep a pasted book, and never throws when storage is unavailable", () => {
        const storage = memoryStorage();
        writeDraft("rewrite-summary", "a draft", storage);
        writeDraft("rewrite-summary", "x".repeat(DRAFT_MAX_LENGTH + 1), storage);
        expect(readDraft("rewrite-summary", storage)).toBe("");
        const broken = {
            getItem: () => {
                throw new Error("denied");
            },
            setItem: () => {
                throw new Error("quota");
            },
            removeItem: () => {
                throw new Error("denied");
            },
        };
        expect(() => writeDraft("rewrite-summary", "a draft", broken)).not.toThrow();
        expect(readDraft("rewrite-summary", broken)).toBe("");
        expect(readDraft("rewrite-summary", null)).toBe("");
    });
});

describe("grading very long input", () => {
    it("stays fast on a huge paste and grades only the start", () => {
        for (const id of [
            "rewrite-summary",
            "rewrite-bug-report",
            "rewrite-plan-ready-task",
            "subagent-brief-rewrite",
        ]) {
            const entry = findLevelContent(id);
            if (!entry || entry.level.kind !== "exercise" || entry.level.exercise.kind !== "rewrite")
                throw new Error(id);
            const exercise = entry.level.exercise;
            const started = performance.now();
            for (const filler of ["a", "ab/", "x.y-", "nicht ", "only ", "1 "]) {
                gradeRewrite(exercise, filler.repeat(400_000 / filler.length));
            }
            expect(performance.now() - started, id).toBeLessThan(3000);
            // What comes after the graded part cannot turn a weak prompt into a pass.
            const late = " ".repeat(GRADED_LENGTH) + exercise.model.en;
            expect(gradeRewrite(exercise, exercise.weak.en + late).passed).toBe(false);
        }
    });
});
