import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { mathApp } from "~/app.config";
import { CourseMap } from "~/components/home/CourseMap";
import { QuickCheckView, SimView, StepExample } from "~/components/lesson/Interactive";
import { LabView } from "~/components/lesson/LabView";
import { LessonView } from "~/components/lesson/LessonView";
import { TaskCard } from "~/components/tasks/TaskCard";
import { LanguageProvider } from "~/contexts/LanguageContext";
import { ALL_LEVELS, COURSES } from "~/content/courses";
import { progressStore } from "~/lib/progress";
import { resolveTasks } from "~/lib/tasks";

import type { Lab, QuickCheck, WorkedExample } from "~/content/types";

function renderWithLanguage(node: React.ReactNode) {
    return render(<LanguageProvider>{node}</LanguageProvider>);
}

function useGerman() {
    localStorage.setItem(mathApp.storageKeys.language, "de");
    localStorage.setItem(mathApp.storageKeys.languageExplicit, "1");
}

beforeEach(() => {
    localStorage.clear();
    progressStore.reset();
});
afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
});

describe("a lesson page", () => {
    for (const { course, level } of ALL_LEVELS) {
        it(`${course.id}/${level.id} shows every part of its lesson in both languages`, () => {
            const english = renderWithLanguage(<LessonView level={level} />);
            const headings = [...english.container.querySelectorAll("h2")].map(heading => heading.textContent);
            for (const name of ["The idea", "Typical mistakes", "Quick check", "Remember"])
                expect(headings).toContain(name);
            expect(english.container.querySelector(".katex-error")).toBeNull();
            cleanup();

            useGerman();
            const german = renderWithLanguage(<LessonView level={level} />);
            const titel = [...german.container.querySelectorAll("h2")].map(heading => heading.textContent);
            for (const name of ["Die Idee", "Typische Fehler", "Merke"]) expect(titel).toContain(name);
            expect(german.container.querySelector(".katex-error")).toBeNull();
        });
    }
});

describe("a worked example", () => {
    const example: WorkedExample = {
        title: { en: "Solve it", de: "Löse es" },
        steps: [
            { en: "first thing", de: "erstens" },
            { en: "second thing", de: "zweitens" },
            { en: "third thing", de: "drittens" },
            { en: "fourth thing", de: "viertens" },
        ],
    };

    it("starts with one step and shows the next one on each click", () => {
        renderWithLanguage(<StepExample example={example} />);
        expect(screen.getByText("first thing")).toBeInTheDocument();
        expect(screen.queryByText("second thing")).toBeNull();
        expect(screen.getByText("Step 1 of 4")).toBeInTheDocument();

        fireEvent.click(screen.getByRole("button", { name: "Next step" }));
        expect(screen.getByText("second thing")).toBeInTheDocument();
        expect(screen.queryByText("third thing")).toBeNull();
        expect(screen.getByText("Step 2 of 4")).toBeInTheDocument();
    });

    it("shows all steps at once on request, and then offers no more steps", () => {
        renderWithLanguage(<StepExample example={example} />);
        fireEvent.click(screen.getByRole("button", { name: "Show all steps" }));
        expect(screen.getByText("fourth thing")).toBeInTheDocument();
        expect(screen.queryByRole("button", { name: "Next step" })).toBeNull();
        expect(screen.queryByRole("button", { name: "Show all steps" })).toBeNull();
    });
});

describe("a quick check", () => {
    const check: QuickCheck = {
        question: { en: "Which one is even?", de: "Welche ist gerade?" },
        options: [
            { label: "seven", why: { en: "Seven leaves a rest.", de: "Sieben lässt einen Rest." } },
            { label: "eight", correct: true, why: { en: "Eight is two times four.", de: "Acht ist zwei mal vier." } },
            { label: "nine", why: { en: "Nine leaves a rest.", de: "Neun lässt einen Rest." } },
        ],
    };

    it("explains a wrong pick and lets the learner try again", () => {
        renderWithLanguage(<QuickCheckView check={check} />);
        fireEvent.click(screen.getByRole("button", { name: /seven/ }));
        expect(screen.getByText("Not quite.")).toBeInTheDocument();
        expect(screen.getByText("Seven leaves a rest.")).toBeInTheDocument();
        expect(screen.getByRole("button", { name: /eight/ })).toBeEnabled();

        fireEvent.click(screen.getByRole("button", { name: /eight/ }));
        expect(screen.getByText("Right.")).toBeInTheDocument();
        expect(screen.getByText("Eight is two times four.")).toBeInTheDocument();
        expect(screen.queryByText("Seven leaves a rest.")).toBeNull();
    });

    it("closes the other options once the right one is picked", () => {
        renderWithLanguage(<QuickCheckView check={check} />);
        fireEvent.click(screen.getByRole("button", { name: /eight/ }));
        expect(screen.getByRole("button", { name: /eight/ })).toHaveAttribute("aria-pressed", "true");
        expect(screen.getByRole("button", { name: /seven/ })).toBeDisabled();
        expect(screen.getByRole("button", { name: /nine/ })).toBeDisabled();
    });
});

describe("a lab", () => {
    const lab: Lab = {
        view: [-5, 5, -5, 5],
        caption: { en: "Move P and change a.", de: "Bewege P und ändere a." },
        sliders: [{ name: "a", min: 0, max: 4, step: 1, value: 2 }],
        points: [{ name: "P", at: [1, 1] }],
        scene: (v, p) => ({
            items: [{ kind: "point", at: p.P!, tone: "gold" }],
            readouts: [{ label: "sum", tex: String(v.a! + p.P![0] + p.P![1]) }],
            note: { en: `a is ${v.a}`, de: `a ist ${v.a}` },
        }),
    };

    it("moves a point with the arrow keys and stops at the edge of the view", () => {
        renderWithLanguage(<LabView lab={lab} />);
        const handle = screen.getByRole("slider", { name: /Point P/ });
        expect(handle).toHaveAttribute("aria-valuetext", "(1 | 1)");

        fireEvent.keyDown(handle, { key: "ArrowRight" });
        fireEvent.keyDown(handle, { key: "ArrowUp" });
        expect(handle).toHaveAttribute("aria-valuetext", "(2 | 2)");

        for (let press = 0; press < 12; press++) fireEvent.keyDown(handle, { key: "ArrowLeft" });
        expect(handle).toHaveAttribute("aria-valuetext", "(-5 | 2)");
    });

    it("answers a slider at once, and goes back to the start on request", () => {
        const { container } = renderWithLanguage(<LabView lab={lab} />);
        const reset = screen.getByRole("button", { name: "Back to the start" });
        expect(reset).toBeDisabled();
        expect(screen.getByText("a is 2")).toBeInTheDocument();

        fireEvent.change(container.querySelector('input[type="range"]')!, { target: { value: "4" } });
        expect(screen.getByText("a is 4")).toBeInTheDocument();
        expect(reset).toBeEnabled();

        fireEvent.click(reset);
        expect(screen.getByText("a is 2")).toBeInTheDocument();
        expect(reset).toBeDisabled();
    });

    it("writes numbers the German way in German", () => {
        useGerman();
        renderWithLanguage(<LabView lab={{ ...lab, points: [{ name: "P", at: [0.5, 1], snap: 0.5 }] }} />);
        expect(screen.getByRole("slider", { name: /Punkt P/ })).toHaveAttribute("aria-valuetext", "(0,5 | 1)");
    });
});

describe("a chance experiment", () => {
    it("counts the throws and starts over on request", () => {
        renderWithLanguage(
            <SimView sim={{ kind: "die", caption: { en: "Throw a die.", de: "Wirf einen Würfel." } }} />,
        );
        expect(screen.getByText(/0 throws so far/)).toBeInTheDocument();
        expect(screen.getByRole("button", { name: "Start over" })).toBeDisabled();

        fireEvent.click(screen.getByRole("button", { name: "100×" }));
        fireEvent.click(screen.getByRole("button", { name: "10×" }));
        expect(screen.getByText(/110 throws so far/)).toBeInTheDocument();

        fireEvent.click(screen.getByRole("button", { name: "Start over" }));
        expect(screen.getByText(/0 throws so far/)).toBeInTheDocument();
    });

    it("puts every throw of two dice on one of the sums 2 to 12", () => {
        vi.spyOn(Math, "random").mockReturnValue(0.999);
        renderWithLanguage(<SimView sim={{ kind: "two-dice", caption: { en: "Two dice.", de: "Zwei Würfel." } }} />);
        fireEvent.click(screen.getByRole("button", { name: "10×" }));
        // Two sixes every time: the whole share sits on the last bar.
        expect(screen.getByText("100.0 %")).toBeInTheDocument();
    });
});

describe("the course overview", () => {
    const toggles = () =>
        mathApp.courses.map(course => {
            const row = document.getElementById(`course-${course.id}`)!;
            return within(row).getAllByRole("button")[0]!;
        });

    it("opens one course at the start and names what there is", () => {
        renderWithLanguage(<CourseMap />);
        expect(screen.getByText(/10 courses with 34 topics and 89 levels, 0 levels done/)).toBeInTheDocument();
        const open = toggles().filter(button => button.getAttribute("aria-expanded") === "true");
        expect(open).toHaveLength(1);
        expect(open[0]).toBe(toggles()[0]);
        expect(screen.getByRole("link", { name: /Start with/ })).toBeInTheDocument();
    });

    it("opens and closes a course on a click", () => {
        renderWithLanguage(<CourseMap />);
        const second = toggles()[1]!;
        expect(second).toHaveAttribute("aria-expanded", "false");
        fireEvent.click(second);
        expect(second).toHaveAttribute("aria-expanded", "true");
        expect(toggles()[0]).toHaveAttribute("aria-expanded", "true");
        fireEvent.click(second);
        expect(second).toHaveAttribute("aria-expanded", "false");
    });

    it("opens and closes all courses with one button", () => {
        renderWithLanguage(<CourseMap />);
        fireEvent.click(screen.getByRole("button", { name: "Open all courses" }));
        for (const button of toggles()) expect(button).toHaveAttribute("aria-expanded", "true");
        for (const { level } of ALL_LEVELS) expect(screen.getAllByText(level.title.en).length).toBeGreaterThan(0);

        fireEvent.click(screen.getByRole("button", { name: "Close all courses" }));
        for (const button of toggles()) expect(button).toHaveAttribute("aria-expanded", "false");
    });

    it("sorts the levels of a course into its topics, each with its own count", () => {
        const first = COURSES[0]!;
        progressStore.complete(first.levels[0]!.id, 3);
        renderWithLanguage(<CourseMap />);
        const row = document.getElementById(`course-${first.id}`)!;
        const headings = within(row).getAllByRole("heading", { level: 5 });
        expect(headings.map(heading => heading.textContent)).toEqual(
            first.sections.map(
                (section, index) => `${section.title.en}${index === 0 ? 1 : 0} of ${section.levels.length}`,
            ),
        );
        for (const section of first.sections) {
            const block = document.getElementById(`section-${first.id}-${section.id}`)!;
            expect(within(block).getAllByRole("listitem")).toHaveLength(section.levels.length);
        }
    });

    it("names the topics of a folded course on its row", () => {
        renderWithLanguage(<CourseMap />);
        const folded = COURSES[1]!;
        const button = toggles()[1]!;
        expect(button).toHaveTextContent(folded.sections.map(section => section.title.en).join(", "));
    });

    it("opens a course from the topic picker and keeps the others as they are", () => {
        renderWithLanguage(<CourseMap />);
        const picker = screen.getByRole("navigation", { name: "Jump to a topic" });
        expect(within(picker).getAllByRole("link")).toHaveLength(COURSES.length);
        fireEvent.click(within(picker).getByRole("link", { name: "Statistics" }));
        const index = COURSES.findIndex(course => course.id === "stochastics");
        expect(toggles()[index]).toHaveAttribute("aria-expanded", "true");
        expect(toggles()[0]).toHaveAttribute("aria-expanded", "true");
        expect(within(picker).getByRole("link", { name: "Statistics" })).toHaveAttribute("href", "#course-stochastics");
    });

    it("opens the course to continue once a level is done", () => {
        const first = mathApp.courses[0]!;
        for (const level of first.levels) progressStore.complete(level.id, 3);
        renderWithLanguage(<CourseMap />);
        const second = toggles()[1]!;
        expect(second).toHaveAttribute("aria-expanded", "true");
        expect(toggles()[0]).toHaveAttribute("aria-expanded", "false");
    });
});

describe("the hint of a task", () => {
    const tasks = ALL_LEVELS.flatMap(entry => resolveTasks(entry.level.tasks, 77, entry.level.id));
    const plain = tasks.find(task => !task.hint)!;
    const notes = [
        { en: "Line one to remember.", de: "Erste Zeile." },
        { en: "Line two to remember.", de: "Zweite Zeile." },
    ];

    it("falls back to what the level teaches when the task brings no hint of its own", () => {
        renderWithLanguage(<TaskCard task={plain} number={1} count={1} last onDone={() => {}} notes={notes} />);
        fireEvent.click(screen.getByRole("button", { name: "Hint" }));
        expect(screen.getByText("What you need for this task:")).toBeInTheDocument();
        expect(screen.getByText("Line one to remember.")).toBeInTheDocument();
        expect(screen.getByText("Line two to remember.")).toBeInTheDocument();
        expect(screen.queryByRole("button", { name: "Hint" })).toBeNull();
    });

    it("offers no hint when there is neither a hint nor notes", () => {
        renderWithLanguage(<TaskCard task={plain} number={1} count={1} last onDone={() => {}} />);
        expect(screen.queryByRole("button", { name: "Hint" })).toBeNull();
    });
});
