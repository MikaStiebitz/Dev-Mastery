import { fireEvent, render, screen } from "@testing-library/react";
import { BookOpen, FlaskConical, Trophy } from "lucide-react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { MasteryNavbar, type NavDestination } from "../src/ui/MasteryNavbar";

const destinations: NavDestination[] = [
    { href: "/courses/", label: "Courses", icon: BookOpen, group: "Learn", current: true },
    { href: "/playground/", label: "Playground", icon: FlaskConical, group: "Learn" },
    { href: "/achievements/", label: "Achievements", icon: Trophy, group: "Explore" },
];

/** jsdom has no layout: give the bar a room of `room` px and every measured cell 100 px. */
function layout(room: number) {
    vi.spyOn(HTMLElement.prototype, "clientWidth", "get").mockReturnValue(room);
    vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockReturnValue({ width: 100 } as DOMRect);
}

function bar() {
    return render(
        <MasteryNavbar
            appId="git"
            language="en"
            label="Main navigation"
            brand={<a href="/">Brand</a>}
            brandMark={<span>Mark</span>}
            destinations={destinations}
            languages={[
                { code: "en", nativeName: "English" },
                { code: "de", nativeName: "Deutsch" },
            ]}
            languageLabel="Language"
            onLanguageChange={() => {}}
            xp={{ text: "10 XP" }}
        />,
    );
}

beforeEach(() => {
    vi.stubGlobal(
        "ResizeObserver",
        class {
            observe() {}
            disconnect() {}
            unobserve() {}
        },
    );
});
afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
});

function inline(): string[] {
    // The visible list, not the aria-hidden measuring copy.
    return screen
        .getAllByRole("link", { name: /Courses|Playground|Achievements/ })
        .filter(link => link.closest("[aria-hidden]") === null)
        .map(link => link.textContent ?? "");
}

describe("MasteryNavbar", () => {
    it("shows every destination as a link when there is room, and no More", () => {
        layout(1000);
        bar();
        expect(inline()).toEqual(["Courses", "Playground", "Achievements"]);
        expect(screen.queryByRole("button", { name: /More/ })).toBeNull();
        expect(screen.getByRole("link", { name: "Courses" })).toHaveAttribute("aria-current", "page");
    });

    it("moves the last destinations into More as the room shrinks", () => {
        // Cells are 100px: two cells and More need 308, three need 308 as well; 250 leaves one.
        layout(250);
        bar();
        expect(inline()).toEqual(["Courses"]);
        fireEvent.click(screen.getByRole("button", { name: /More/ }));
        const items = screen.getAllByRole("menuitem").map(item => item.textContent);
        expect(items).toEqual(["Playground", "Achievements"]);
    });

    it("keeps one Menu with every destination, grouped, for a phone", () => {
        layout(0);
        bar();
        fireEvent.click(screen.getByRole("button", { name: "Menu" }));
        expect(screen.getAllByRole("menuitem").map(item => item.textContent)).toEqual([
            "Courses",
            "Playground",
            "Achievements",
        ]);
        expect(screen.getByText("Learn")).toBeInTheDocument();
        expect(screen.getByText("Explore")).toBeInTheDocument();
    });
});
