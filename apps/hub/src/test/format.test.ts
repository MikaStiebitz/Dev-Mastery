import { describe, expect, it } from "vitest";

import { formatAgo, percentLabel } from "~/lib/format";

describe("percentLabel", () => {
    it("never calls a first level of hundreds zero", () => {
        expect(percentLabel(1, 0, "en")).toBe("<1%");
        expect(percentLabel(0, 0, "en")).toBe("0%");
        expect(percentLabel(7, 1, "de")).toBe("1%");
        expect(percentLabel(669, 100, "tr")).toBe("%100");
        expect(percentLabel(1, 0, "fa")).toBe("کمتر از ۱٪");
    });
});

describe("formatAgo", () => {
    const now = new Date(2026, 11, 10, 1, 0).getTime();

    it("speaks in calendar days once a day has passed", () => {
        expect(formatAgo(new Date(2026, 11, 9, 23, 0).getTime(), now, "en")).toBe("2 hours ago");
        expect(formatAgo(new Date(2026, 11, 9, 0, 30).getTime(), now, "en")).toBe("yesterday");
        expect(formatAgo(new Date(2026, 11, 9, 0, 30).getTime(), now, "de")).toBe("gestern");
        // 26 hours back, but two calendar days: the day before yesterday.
        expect(formatAgo(new Date(2026, 11, 8, 23, 0).getTime(), now, "en")).toBe("2 days ago");
        expect(formatAgo(new Date(2026, 11, 1, 12, 0).getTime(), now, "de")).toBe("vor 9 Tagen");
    });

    it("never lands in the future when the clocks disagree", () => {
        expect(formatAgo(now + 60_000, now, "en")).toBe("now");
    });
});
