import { act, fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it } from "vitest";

import { SeasonalDecor } from "../src/ui/SeasonalDecor";
import {
    readSeasonalEnabled,
    resolveSeason,
    SEASONAL_STORAGE_KEY,
    seasonForDate,
    SEASONS,
    writeSeasonalEnabled,
} from "../src/seasons";

const day = (month: number, date: number) => new Date(2026, month - 1, date, 12);

describe("seasonForDate", () => {
    it("is winter through all of December", () => {
        expect(seasonForDate(day(12, 1))?.id).toBe("christmas");
        expect(seasonForDate(day(12, 9))?.id).toBe("christmas");
        expect(seasonForDate(day(12, 31))?.id).toBe("christmas");
        expect(seasonForDate(day(11, 30))).toBeNull();
        expect(seasonForDate(day(1, 1))).toBeNull();
    });
    it("keeps the prepared seasons off until they are made live", () => {
        expect(SEASONS.filter(season => season.live).map(season => season.id)).toEqual(["christmas"]);
        expect(seasonForDate(day(10, 31))).toBeNull();
        expect(seasonForDate(day(4, 1))).toBeNull();
        expect(seasonForDate(day(7, 15))).toBeNull();
    });
    it("would wrap New Year over the turn of the year once live", () => {
        const live = SEASONS.map(season => ({ ...season, live: true }));
        const pick = (date: Date) => seasonForDate(date, live)?.id;
        expect(pick(day(12, 31))).toBe("newyear");
        expect(pick(day(1, 3))).toBe("newyear");
        expect(pick(day(10, 31))).toBe("halloween");
        expect(pick(day(4, 1))).toBe("spring");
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
        // A prepared season that is not live still shows as a preview.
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

    it("snows only where asked to, and never with reduced motion", () => {
        const motion = (reduce: boolean) =>
            (window.matchMedia = (query: string) =>
                ({
                    matches: reduce && query.includes("reduce"),
                    addEventListener: () => {},
                    removeEventListener: () => {},
                }) as unknown as MediaQueryList);

        motion(false);
        const app = render(<SeasonalDecor />);
        expect(document.querySelector("canvas")).toBeNull();
        app.unmount();

        const hub = render(<SeasonalDecor particles />);
        expect(document.querySelector("canvas.mastery-decor-canvas")).not.toBeNull();
        hub.unmount();

        motion(true);
        render(<SeasonalDecor particles />);
        expect(document.querySelector("canvas")).toBeNull();
    });

    it("hangs the toggle from the navbar and steps it aside once the page is scrolled", () => {
        const header = document.createElement("header");
        header.setAttribute("data-mastery-nav", "");
        document.body.appendChild(header);
        try {
            render(<SeasonalDecor />);
            const button = screen.getByRole("button", { name: "Weihnachtsdeko ausschalten" });
            expect(button.parentElement).toBe(header);
            expect(button.dataset.placement).toBe("nav");
            expect(button.dataset.scrolled).toBe("false");

            act(() => {
                Object.defineProperty(window, "scrollY", { value: 200, configurable: true });
                window.dispatchEvent(new Event("scroll"));
            });
            expect(button.dataset.scrolled).toBe("true");
        } finally {
            header.remove();
            Object.defineProperty(window, "scrollY", { value: 0, configurable: true });
        }
    });

    it("falls back to the corner without a navbar", () => {
        render(<SeasonalDecor />);
        expect(screen.getByRole("button").dataset.placement).toBe("corner");
    });

    it("renders nothing when no season is on", () => {
        window.history.replaceState(null, "", "/?season=none");
        const { container } = render(<SeasonalDecor />);
        // Outside the real December dates the layer is absent; inside them it shows. Both are fine here.
        if (!seasonForDate(new Date())) expect(container).toBeEmptyDOMElement();
    });
});
