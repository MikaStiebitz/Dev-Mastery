import { describe, expect, it } from "vitest";
import { fill } from "~/components/exam/text";

describe("filling an exam text", () => {
    it("fills every occurrence and leaves an unknown placeholder visible", () => {
        expect(fill("{n} of {n}, {other}", { n: 3 })).toBe("3 of 3, {other}");
        expect(fill("Task {n}: {title}", { n: 1, title: "Your first commit" }, "en")).toBe("Task 1: Your first commit");
    });

    it("sets the direction marks of a Persian text by what it says once it is filled", () => {
        // Persian throughout: marked as a template, number and title changed places.
        expect(fill("آزمون نهایی · مسئلهٔ {n}: {title}", { n: 1, title: "اولین کامیت شما" }, "fa")).toBe(
            "آزمون نهایی · مسئلهٔ 1: اولین کامیت شما",
        );
        expect(fill("{solved}/{total} مسئله", { solved: 3, total: 10 }, "fa")).toBe("\u20663/10\u2069 مسئله");
        expect(fill("{solved}/{total} مسئله", { solved: 3, total: 10 })).toBe("3/10 مسئله");
    });
});
