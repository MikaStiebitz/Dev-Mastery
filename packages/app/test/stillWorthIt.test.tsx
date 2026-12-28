import { render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { LIVE_APPS } from "../src/registry";
import { buildYear, currentYear, STILL_WORTH_IT } from "../src/stillWorthIt";
import { StillWorthIt } from "../src/ui/StillWorthIt";

afterEach(() => vi.useRealTimers());

describe("StillWorthIt", () => {
    it("has a question and an answer for the hub and every live app", () => {
        for (const id of ["hub", ...LIVE_APPS.map(app => app.id)]) {
            const text = STILL_WORTH_IT[id];
            expect(text, id).toBeDefined();
            expect(text!.question(2027).en, id).toContain("2027");
            expect(text!.question(2027).de, id).toContain("2027");
        }
    });

    it("asks about the year the visitor is in", () => {
        vi.useFakeTimers({ now: new Date(2027, 0, 1, 0, 1) });
        render(<StillWorthIt app="git" language="en" />);
        expect(screen.getByRole("heading").textContent).toBe("Learning Git yourself in 2027: still a thing?");
    });

    it("speaks German", () => {
        vi.useFakeTimers({ now: new Date(2026, 11, 29) });
        render(<StillWorthIt app="sql" language="de" />);
        expect(screen.getByRole("heading").textContent).toBe("2026 noch selbst SQL lernen: lohnt sich das?");
        expect(screen.getByText("Ja.")).toBeInTheDocument();
    });

    it("never goes back before the year it was built in", () => {
        expect(currentYear(2027, new Date(2020, 5, 1))).toBe(2027);
        expect(buildYear(undefined)).toBe(2026);
        expect(buildYear("2028")).toBe(2028);
    });

    it("stays away for an app without a text", () => {
        const { container } = render(<StillWorthIt app="react" language="en" />);
        expect(container).toBeEmptyDOMElement();
    });
});
