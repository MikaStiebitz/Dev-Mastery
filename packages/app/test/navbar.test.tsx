import { ALL_LANGUAGES, LANGUAGE_REGISTRY } from "@mastery/i18n/languages";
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

const languages = ALL_LANGUAGES.map(code => LANGUAGE_REGISTRY[code]);

function bar(language = "en", onLanguageChange: (code: string) => void = () => {}) {
    return render(
        <MasteryNavbar
            appId="git"
            language={language}
            label="Main navigation"
            brand={<a href="/">Brand</a>}
            brandMark={<span>Mark</span>}
            destinations={destinations}
            languages={languages}
            languageLabel="Language"
            onLanguageChange={onLanguageChange}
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

    it("offers the languages in a menu, each under its own name, and marks the one in use", () => {
        layout(1000);
        const onLanguageChange = vi.fn();
        bar("pt-BR", onLanguageChange);
        const button = screen.getByRole("button", { name: "Language: Português (Brasil)" });
        expect(button).toHaveTextContent("pt");
        fireEvent.click(button);
        const items = screen.getAllByRole("menuitem");
        expect(items.map(item => item.textContent)).toEqual(languages.map(option => option.nativeName));
        expect(items.map(item => item.lang)).toEqual([...ALL_LANGUAGES]);
        expect(items.filter(item => item.getAttribute("aria-current")).map(item => item.lang)).toEqual(["pt-BR"]);
        fireEvent.click(screen.getByRole("menuitem", { name: "فارسی" }));
        expect(onLanguageChange).toHaveBeenCalledWith("fa");
        expect(screen.queryByRole("menu")).toBeNull();
    });
});
