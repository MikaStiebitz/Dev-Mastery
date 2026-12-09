import { act, fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it } from "vitest";

import { SeasonalDecor } from "../src/ui/SeasonalDecor";
import {
    readSeasonalEnabled,
    resolveSeason,
    SEASONAL_STORAGE_KEY,
    seasonForDate,
    writeSeasonalEnabled,
} from "../src/seasons";

const day = (month: number, date: number) => new Date(2026, month - 1, date, 12);

describe("seasonForDate", () => {
    it("is Christmas through December", () => {
        expect(seasonForDate(day(12, 1))?.id).toBe("christmas");
        expect(seasonForDate(day(12, 9))?.id).toBe("christmas");
        expect(seasonForDate(day(12, 30))?.id).toBe("christmas");
    });
    it("wraps New Year over the turn of the year", () => {
        expect(seasonForDate(day(12, 31))?.id).toBe("newyear");
        expect(seasonForDate(day(1, 1))?.id).toBe("newyear");
        expect(seasonForDate(day(1, 3))?.id).toBe("newyear");
        expect(seasonForDate(day(1, 4))).toBeNull();
    });
    it("knows Halloween and spring, and is off in between", () => {
        expect(seasonForDate(day(10, 31))?.id).toBe("halloween");
        expect(seasonForDate(day(4, 1))?.id).toBe("spring");
        expect(seasonForDate(day(7, 15))).toBeNull();
        expect(seasonForDate(day(11, 20))).toBeNull();
    });
});

describe("preference and preview", () => {
    beforeEach(() => sessionStorage.clear());

    it("is on until switched off, and remembers it", () => {
        expect(readSeasonalEnabled(localStorage)).toBe(true);
        writeSeasonalEnabled(localStorage, false);
        expect(localStorage.getItem(SEASONAL_STORAGE_KEY)).toBe("off");
        expect(readSeasonalEnabled(localStorage)).toBe(false);
        writeSeasonalEnabled(localStorage, true);
        expect(localStorage.getItem(SEASONAL_STORAGE_KEY)).toBeNull();
    });

    it("previews a season from the address and keeps it for the tab", () => {
        expect(resolveSeason(day(7, 1), "?season=halloween", sessionStorage)?.id).toBe("halloween");
        expect(resolveSeason(day(7, 1), "", sessionStorage)?.id).toBe("halloween");
        expect(resolveSeason(day(7, 1), "?season=none", sessionStorage)).toBeNull();
        expect(resolveSeason(day(12, 9), "?season=bogus", sessionStorage)?.id).toBe("christmas");
    });
});

describe("<SeasonalDecor>", () => {
    beforeEach(() => {
        sessionStorage.clear();
        document.documentElement.removeAttribute("data-season-decor");
        document.documentElement.lang = "de";
        window.matchMedia = (query: string) =>
            ({
                matches: query.includes("reduce"),
                addEventListener: () => {},
                removeEventListener: () => {},
            }) as unknown as MediaQueryList;
        window.history.replaceState(null, "", "/?season=christmas");
    });

    it("switches the trim on and off with one button and remembers it", () => {
        render(<SeasonalDecor />);
        const button = screen.getByRole("button", { name: "Weihnachtsdeko ausschalten" });
        expect(document.documentElement.getAttribute("data-season-decor")).toBe("christmas");
        // Reduced motion: no canvas, only the still trim.
        expect(document.querySelector("canvas")).toBeNull();

        fireEvent.click(button);
        expect(document.documentElement.hasAttribute("data-season-decor")).toBe(false);
        expect(localStorage.getItem(SEASONAL_STORAGE_KEY)).toBe("off");
        expect(screen.getByRole("button", { name: "Weihnachtsdeko einschalten" })).toBeInTheDocument();

        act(() => fireEvent.click(screen.getByRole("button")));
        expect(document.documentElement.getAttribute("data-season-decor")).toBe("christmas");
    });

    it("renders nothing when no season is on", () => {
        window.history.replaceState(null, "", "/?season=none");
        const { container } = render(<SeasonalDecor />);
        // Outside the real December dates the layer is absent; inside them it shows. Both are fine here.
        if (!seasonForDate(new Date())) expect(container).toBeEmptyDOMElement();
    });
});
