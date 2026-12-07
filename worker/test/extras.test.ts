import { describe, expect, it } from "vitest";

import { EMPTY_EXTRAS, findExtrasApp, mergeExtras, validateExtras, type Extras } from "../src/extras";

const sql = findExtrasApp("sql")!;
const git = findExtrasApp("git")!;

const exam = (over: Record<string, unknown> = {}) => ({
    passed: true,
    passedAt: "2026-12-01T10:00:00.000Z",
    bestSolved: 3,
    total: 4,
    attempts: 2,
    lastTaskIds: ["a"],
    ...over,
});

function make(raw: unknown): Extras {
    const extras = validateExtras(raw, sql);
    if (!extras) throw new Error("fixture is malformed");
    return extras;
}

const A = make({
    exams: { beginner: exam() },
    certificates: { kept: ["beginner"], issued: { beginner: "2026-12-02" } },
    shop: { owned: ["zebra", "dusk"] },
    arcade: { "bug-hunt": { best: 50, plays: 2, paid: true } },
});
const B = make({
    exams: { beginner: exam({ passed: false, bestSolved: 4, attempts: 3, passedAt: undefined, lastTaskIds: ["z"] }) },
    certificates: { kept: ["sql-advanced"], issued: { beginner: "2026-11-30" } },
    shop: { owned: ["wide"] },
    arcade: { "bug-hunt": { best: 70, plays: 1, paid: false }, "result-guess": { best: 9, plays: 1, paid: true } },
});

describe("mergeExtras", () => {
    it("is idempotent, commutative and has the empty document as identity", () => {
        const ab = mergeExtras(A, B, sql);
        expect(mergeExtras(ab, ab, sql)).toEqual(ab);
        expect(mergeExtras(ab, A, sql)).toEqual(ab);
        expect(mergeExtras(B, A, sql)).toEqual(ab);
        expect(mergeExtras(A, EMPTY_EXTRAS, sql)).toEqual(A);
        expect(mergeExtras(EMPTY_EXTRAS, A, sql)).toEqual(A);
    });

    it("is associative", () => {
        const C = make({ shop: { owned: ["legend"] }, arcade: { "clause-order": { best: 5, plays: 1, paid: true } } });
        expect(mergeExtras(mergeExtras(A, B, sql), C, sql)).toEqual(mergeExtras(A, mergeExtras(B, C, sql), sql));
    });

    it("combines an exam the way Git Mastery's own merge does", () => {
        const merged = mergeExtras(A, B, sql).exams.beginner!;
        expect(merged.passed).toBe(true); // a pass is never taken back
        expect(merged.passedAt).toBe("2026-12-01T10:00:00.000Z");
        expect(merged.bestSolved).toBe(4);
        expect(merged.attempts).toBe(3);
        expect(merged.lastTaskIds).toEqual(["z"]); // from the copy that saw more attempts
    });

    it("takes the earlier issue date and the larger arcade figures, and ORs the paid flag", () => {
        const merged = mergeExtras(A, B, sql);
        expect(merged.certificates.issued.beginner).toBe("2026-11-30");
        expect(merged.certificates.kept).toEqual(["beginner", "sql-advanced"]);
        expect(merged.arcade["bug-hunt"]).toEqual({ best: 70, plays: 2, paid: true });
    });

    it("orders lists by the app's own order, so equal sets are equal documents", () => {
        const one = make({ shop: { owned: ["dusk", "zebra"] } });
        const two = make({ shop: { owned: ["zebra", "dusk"] } });
        expect(JSON.stringify(mergeExtras(one, two, sql))).toBe(JSON.stringify(mergeExtras(two, one, sql)));
    });
});

describe("validateExtras", () => {
    it("treats every part as optional", () => {
        expect(validateExtras({}, sql)).toEqual(EMPTY_EXTRAS);
    });

    it("keeps only the courses of the app", () => {
        expect(Object.keys(validateExtras({ exams: { pro: exam(), beginner: exam() } }, git)!.exams)).toEqual(
            ["pro", "beginner"].filter(course => git.courses.has(course)),
        );
        expect(Object.keys(validateExtras({ exams: { pro: exam(), beginner: exam() } }, sql)!.exams)).toEqual([
            "beginner",
        ]);
    });

    it("refuses non-objects and wrong types", () => {
        expect(validateExtras(null, sql)).toBeNull();
        expect(validateExtras("x", sql)).toBeNull();
        expect(validateExtras({ arcade: { "bug-hunt": { best: 1.5, plays: 1, paid: true } } }, sql)).toBeNull();
        expect(validateExtras({ arcade: { "bug-hunt": { best: 1, plays: 1 } } }, sql)).toBeNull();
    });
});
