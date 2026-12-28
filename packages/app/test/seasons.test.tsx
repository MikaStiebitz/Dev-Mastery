import { act, fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { SeasonalDecor } from "../src/ui/SeasonalDecor";
import {
    readSeasonalEnabled,
    resolveSeason,
    SEASONAL_STORAGE_KEY,
    seasonForDate,
    SEASONS,
    writeSeasonalEnabled,
} from "../src/seasons";
import { createParticleField } from "../src/seasonalField";

const day = (month: number, date: number) => new Date(2026, month - 1, date, 12);

describe("seasonForDate", () => {
    it("is winter through December, until New Year takes over", () => {
        expect(seasonForDate(day(12, 1))?.id).toBe("christmas");
        expect(seasonForDate(day(12, 9))?.id).toBe("christmas");
        expect(seasonForDate(day(12, 30))?.id).toBe("christmas");
        expect(seasonForDate(day(11, 30))).toBeNull();
    });
    it("switches every other season on by date, for a while", () => {
        const on = (month: number, date: number) => seasonForDate(day(month, date))?.id;
        expect(on(12, 31)).toBe("newyear");
        expect(on(1, 3)).toBe("newyear");
        expect(on(1, 4)).toBeUndefined();
        expect(on(3, 20)).toBe("spring");
        expect(on(6, 21)).toBe("summer");
        expect(on(9, 22)).toBe("autumn");
        expect(on(10, 31)).toBe("halloween");
    });
    it("leaves the page plain most of the year", () => {
        const decorated = Array.from({ length: 365 }, (_, i) => seasonForDate(new Date(2027, 0, i + 1))).filter(
            Boolean,
        );
        expect(decorated.length).toBeLessThan(365 / 3);
    });
    it("can take a season out of the year without losing its preview", () => {
        const off = SEASONS.map(season => ({ ...season, live: false }));
        expect(seasonForDate(day(12, 9), off)).toBeNull();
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
        // A season out of its dates still shows as a preview.
        expect(resolveSeason(day(5, 15), "?season=halloween", sessionStorage)?.id).toBe("halloween");
        expect(resolveSeason(day(5, 15), "", sessionStorage)?.id).toBe("halloween");
        expect(resolveSeason(day(5, 15), "?season=none", sessionStorage)).toBeNull();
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

describe("the moving pictures", () => {
    it("paints every season for a while without failing, wide and narrow", () => {
        const frames: FrameRequestCallback[] = [];
        const raf = vi.spyOn(window, "requestAnimationFrame").mockImplementation(callback => frames.push(callback));
        const painted = vi.fn();
        // Every method of this stand-in context only counts; gradients need a colour stop.
        const context = new Proxy({} as Record<string, unknown>, {
            get: (_, name) =>
                name === "createRadialGradient"
                    ? () => ({ addColorStop: () => {} })
                    : (...args: unknown[]) => painted(name, ...args),
            set: () => true,
        });
        const getContext = vi
            .spyOn(HTMLCanvasElement.prototype, "getContext")
            .mockReturnValue(context as unknown as CanvasRenderingContext2D);
        try {
            for (const width of [1280, 390]) {
                window.innerWidth = width;
                for (const season of SEASONS) {
                    painted.mockClear();
                    frames.length = 0;
                    const field = createParticleField(document.createElement("canvas"), season.particles)!;
                    field.start();
                    let now = performance.now();
                    // Twenty seconds: long enough for rockets to burst and bats to set off.
                    for (let i = 0; i < 400; i++) frames.shift()?.((now += 50));
                    field.stop();
                    expect(
                        painted.mock.calls.some(([name]) => ["drawImage", "stroke", "fill"].includes(name as string)),
                    ).toBe(true);
                }
            }
        } finally {
            raf.mockRestore();
            getContext.mockRestore();
            window.innerWidth = 1024;
        }
    });
});
