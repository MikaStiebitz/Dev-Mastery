import { LanguageLoadContext, NO_LANGUAGE_LOAD, type LanguageLoad } from "@mastery/i18n/languageLoad";
import { ALL_LANGUAGES, LANGUAGE_REGISTRY } from "@mastery/i18n/languages";
import { act, fireEvent, render, screen } from "@testing-library/react";
import { BookOpen, FlaskConical, Trophy } from "lucide-react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { LanguageMenu } from "../src/ui/LanguageMenu";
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

describe("LanguageMenu", () => {
    const menu = (load: LanguageLoad, language = "en") => (
        <LanguageLoadContext.Provider value={load}>
            <LanguageMenu languages={languages} language={language} label="Language" onLanguageChange={() => {}} />
        </LanguageLoadContext.Provider>
    );
    const failed = (language: string): LanguageLoad => ({ loading: null, failed: language });

    it("says in the language of the page that a language is on its way, and that it could not be loaded", () => {
        const { container, rerender } = render(menu(NO_LANGUAGE_LOAD));
        // There before it speaks, or a screen reader would miss the first words
        const status = container.querySelector("[aria-live=polite]");
        expect(status).toBeEmptyDOMElement();
        rerender(menu({ loading: "es", failed: null }));
        expect(status).toHaveTextContent("Loading Spanish…");
        rerender(menu(failed("es")));
        expect(status).toHaveTextContent("Could not load Spanish. Check your connection and try again.");
        rerender(menu(failed("pt-BR"), "de"));
        expect(status).toHaveTextContent(/^Portugiesisch \(Brasilien\) konnte nicht geladen werden\./);
        rerender(menu(NO_LANGUAGE_LOAD));
        expect(status).toBeEmptyDOMElement();
    });

    it("takes the notice away after a while, and shows it again for the next failure", () => {
        vi.useFakeTimers();
        const { container, rerender } = render(menu(failed("es")));
        const status = container.querySelector("[aria-live=polite]");
        act(() => vi.advanceTimersByTime(8_000));
        expect(status).toHaveTextContent(/Spanish/);
        act(() => vi.advanceTimersByTime(8_000));
        expect(status).toBeEmptyDOMElement();
        rerender(menu(failed("es")));
        expect(status).toHaveTextContent(/Spanish/);
        vi.useRealTimers();
    });
});
