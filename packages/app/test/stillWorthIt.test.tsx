import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { LIVE_APPS } from "../src/registry";
import { buildYear, currentYear, hubQuestion, STILL_WORTH_IT } from "../src/stillWorthIt";
import { StillWorthIt } from "../src/ui/StillWorthIt";
import { STILL_WORTH_IT_PICTURES } from "../src/ui/StillWorthItScenes";

afterEach(() => vi.useRealTimers());

/** Lets the agent finish typing, or the fix run: without an IntersectionObserver a scene starts at once. */
const wait = () => act(() => vi.advanceTimersByTime(5000));

const button = (name: string) => screen.getByRole("button", { name });

describe("StillWorthIt", () => {
    it("has a scene and a picture for every live app", () => {
        for (const { id } of LIVE_APPS) {
            const scene = STILL_WORTH_IT[id];
            expect(scene, id).toBeDefined();
            expect(STILL_WORTH_IT_PICTURES[id], id).toBeDefined();
            expect(scene!.question(2027).en, id).toContain("2027");
            expect(scene!.question(2027).de, id).toContain("2027");
            expect(scene!.because.en, id).toMatch(/^Because /);
            expect(
                scene!.choices.filter(choice => choice.right),
                id,
            ).toHaveLength(1);
        }
        expect(hubQuestion(2027).en).toContain("2027");
    });

    it("says yes and why before anything is clicked", () => {
        vi.useFakeTimers({ now: new Date(2026, 11, 29) });
        render(<StillWorthIt app="sql" language="de" href="#course" />);
        expect(screen.getByText("Ja.").parentElement).toHaveTextContent(
            "Ja.Weil eine falsche Abfrage ohne Fehlermeldung läuft: 750 statt 450.",
        );
        expect(screen.getByRole("link", { name: "Jetzt spielen" })).toHaveAttribute("href", "#course");
    });

    it("repairs the damage once the visitor has picked the right move", () => {
        vi.useFakeTimers({ now: new Date(2026, 11, 29) });
        render(<StillWorthIt app="git" language="en" href="#path" />);
        wait();
        expect(screen.getByRole("status").textContent).toBe("3 commits gone");

        fireEvent.click(button("git push --force"));
        expect(screen.getByRole("status").textContent).toBe("Not that one");
        expect(button("git push --force")).toBeDisabled();

        fireEvent.click(button("git reflog"));
        wait();
        expect(screen.getByRole("status").textContent).toBe("All back");
        expect(screen.getByRole("link", { name: "Play now" })).toHaveFocus();

        fireEvent.click(button("Again"));
        wait();
        expect(screen.getByRole("status").textContent).toBe("3 commits gone");
    });

    it("asks about the year the visitor is in", () => {
        vi.useFakeTimers({ now: new Date(2027, 0, 1, 0, 1) });
        render(<StillWorthIt app="git" language="en" href="#path" />);
        expect(screen.getByRole("heading").textContent).toBe("Learning Git yourself in 2027: still a thing?");
    });

    it("speaks German", () => {
        vi.useFakeTimers({ now: new Date(2026, 11, 29) });
        render(<StillWorthIt app="agentic" language="de" href="#course" />);
        wait();
        fireEvent.click(button("Ablehnen"));
        wait();
        expect(screen.getByRole("status").textContent).toBe("Der Test ist zurück");
    });

    it("lets the hub visitor play through the apps", () => {
        vi.useFakeTimers({ now: new Date(2026, 11, 29) });
        render(<StillWorthIt app="hub" language="en" href="#games" />);
        expect(screen.getByRole("heading").textContent).toBe("Learning to code yourself in 2026: still a thing?");

        fireEvent.click(button("SQL Mastery"));
        expect(button("SQL Mastery")).toHaveAttribute("aria-pressed", "true");
        fireEvent.click(button("WHERE EXISTS (…)"));
        wait();
        fireEvent.click(button("Next one"));
        const next = LIVE_APPS[LIVE_APPS.findIndex(app => app.id === "sql") + 1]!;
        expect(button(next.name)).toHaveAttribute("aria-pressed", "true");
    });

    it("never goes back before the year it was built in", () => {
        expect(currentYear(2027, new Date(2020, 5, 1))).toBe(2027);
        expect(buildYear(undefined)).toBe(2026);
        expect(buildYear("2028")).toBe(2028);
    });

    it("stays away for an app without a scene", () => {
        const { container } = render(<StillWorthIt app="react" language="en" href="#" />);
        expect(container).toBeEmptyDOMElement();
    });
});
