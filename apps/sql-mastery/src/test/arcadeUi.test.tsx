import "@testing-library/jest-dom/vitest";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { ArcadePage } from "~/components/arcade/ArcadePage";
import { LanguageProvider } from "~/contexts/LanguageContext";
import { ARCADE_KEY, parseArcade } from "~/lib/arcade/games";
import { coinBalance, EMPTY_SHOP } from "~/lib/shop";
import { EMPTY_PROGRESS } from "~/lib/progress";

vi.mock("next/navigation", () => ({ usePathname: () => "/arcade/", useSearchParams: () => new URLSearchParams() }));

beforeEach(() => {
    localStorage.clear();
    localStorage.setItem("sql-mastery-language", "en");
    vi.useFakeTimers({ toFake: ["setInterval", "clearInterval", "setTimeout", "clearTimeout"] });
});
afterEach(() => {
    cleanup();
    vi.useRealTimers();
});

const renderArcade = () =>
    render(
        <LanguageProvider>
            <ArcadePage />
        </LanguageProvider>,
    );

const shownScore = () => Number(screen.getByTestId("arcade-score").textContent!.replace(/\D/g, ""));

describe("arcade page", () => {
    it("lists the four games with their rewards", () => {
        renderArcade();
        for (const id of ["clause-order", "bug-hunt", "result-guess", "join-detective"]) {
            expect(screen.getByTestId(`play-${id}`)).toBeInTheDocument();
        }
        expect(screen.getByTestId("arcade-earned")).toHaveTextContent("0 of 80");
    });

    it("plays Bug Hunt to the end and banks exactly the score it showed", () => {
        renderArcade();
        fireEvent.click(screen.getByTestId("play-bug-hunt"));
        fireEvent.click(screen.getByTestId("arcade-start"));

        // Round one: right on the first tap after three seconds: 100 + 5 × 27.
        act(() => vi.advanceTimersByTime(3000));
        fireEvent.click(screen.getByTestId("bug-word"));
        expect(screen.getByTestId("arcade-outcome")).toHaveTextContent("+235");
        expect(shownScore()).toBe(235);

        // Round two: one wrong tap, then right: 100 − 25 + 5 × 30.
        fireEvent.click(screen.getByTestId("arcade-next"));
        fireEvent.click(screen.getAllByTestId("word")[0]!);
        expect(screen.getByText("This word is right. 2 tries left.")).toBeInTheDocument();
        fireEvent.click(screen.getByTestId("bug-word"));
        expect(shownScore()).toBe(235 + 225);

        // Round three runs out of time and pays nothing.
        fireEvent.click(screen.getByTestId("arcade-next"));
        act(() => vi.advanceTimersByTime(31_000));
        expect(screen.getByTestId("arcade-outcome")).toHaveTextContent("Time is up");
        expect(shownScore()).toBe(460);

        // Rounds four to six: three wrong taps end each one.
        for (let round = 4; round <= 6; round++) {
            fireEvent.click(screen.getByTestId("arcade-next"));
            for (let tap = 0; tap < 3; tap++) fireEvent.click(screen.getAllByTestId("word")[tap]!);
            expect(screen.getByTestId("arcade-outcome")).toHaveTextContent("Not quite");
        }
        // The clock is stopped once a round is over.
        act(() => vi.advanceTimersByTime(60_000));
        expect(shownScore()).toBe(460);

        fireEvent.click(screen.getByTestId("arcade-next"));
        expect(screen.getByTestId("arcade-result")).toHaveTextContent("460");
        expect(screen.getByTestId("arcade-result")).toHaveTextContent("+20 coins");
        expect(screen.getByRole("button", { name: "Share score" })).toBeInTheDocument();

        const stored = parseArcade(localStorage.getItem(ARCADE_KEY));
        expect(stored.games["bug-hunt"]).toEqual({ best: 460, plays: 1, paid: true });
        expect(coinBalance(EMPTY_PROGRESS, EMPTY_SHOP, stored)).toBe(20);
    });

    it("plays a Clause Puzzle round by tapping the clauses in order", () => {
        renderArcade();
        fireEvent.click(screen.getByTestId("play-clause-order"));
        fireEvent.click(screen.getByTestId("arcade-start"));
        // The written order starts with SELECT; the chip that begins with it is the first to tap.
        const chips = () => screen.getAllByTestId("clause-chip");
        const first = chips().find(chip => chip.textContent!.startsWith("SELECT"))!;
        fireEvent.click(first);
        expect(chips().some(chip => chip.textContent!.startsWith("SELECT"))).toBe(false);
        const from = chips().find(chip => chip.textContent!.startsWith("FROM"))!;
        fireEvent.click(from);
        expect(screen.queryByTestId("arcade-outcome")).toBeNull();
    });
});
