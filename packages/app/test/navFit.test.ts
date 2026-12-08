import { describe, expect, it } from "vitest";

import { computeFit } from "../src/navFit";

describe("computeFit", () => {
    const widths = [100, 120, 110, 130];

    it("shows everything, and no More, when everything fits", () => {
        expect(computeFit(widths, 80, 1000, 4)).toBe(4);
        expect(computeFit(widths, 80, 100 + 120 + 110 + 130 + 12, 4)).toBe(4);
    });

    it("gives up the last destination first and reserves room for More", () => {
        // Four need 472; without the last, three need 338 plus a gap and More = 422.
        expect(computeFit(widths, 80, 471, 4)).toBe(3);
        expect(computeFit(widths, 80, 422, 4)).toBe(3);
        expect(computeFit(widths, 80, 421, 4)).toBe(2);
        expect(computeFit(widths, 80, 100 + 4 + 120 + 4 + 80, 4)).toBe(2);
        expect(computeFit(widths, 80, 100 + 4 + 80, 4)).toBe(1);
    });

    it("returns 0 when not even one destination fits next to More", () => {
        expect(computeFit(widths, 80, 183, 4)).toBe(0);
        expect(computeFit(widths, 80, 0, 4)).toBe(0);
        expect(computeFit([], 80, 500, 4)).toBe(0);
    });

    it("never shows more than the limit, however much room there is", () => {
        expect(computeFit(widths, 80, 2000, 4, 2)).toBe(2);
        expect(computeFit(widths, 80, 2000, 4, 0)).toBe(0);
    });
});
