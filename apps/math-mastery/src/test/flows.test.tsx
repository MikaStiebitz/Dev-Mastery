import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { mathApp } from "~/app.config";
import { ExamRunner } from "~/components/exam/ExamRunner";
import { Hero } from "~/components/home/Hero";
import { LevelView } from "~/components/LevelView";
import { TaskCard } from "~/components/tasks/TaskCard";
import { LanguageProvider } from "~/contexts/LanguageContext";
import { ALL_LEVELS, COURSES } from "~/content/courses";
import { drawExam, EXAM_SIZE } from "~/lib/exam";
import { progressStore } from "~/lib/progress";

import type { Task } from "~/content/types";
import { resolveTasks } from "~/lib/tasks";

import { solveInUi } from "./ui";

function renderWithLanguage(node: React.ReactNode) {
    return render(<LanguageProvider>{node}</LanguageProvider>);
}

beforeEach(() => {
    localStorage.clear();
    progressStore.reset();
});
afterEach(cleanup);

const allTasks = ALL_LEVELS.flatMap(entry => resolveTasks(entry.level.tasks, 77, entry.level.id));

const firstOfEachKind = (() => {
    const seen = new Map<string, Task>();
    for (const task of allTasks) if (!seen.has(task.kind)) seen.set(task.kind, task);
    return [...seen.values()];
})();

/** Fixes the seed a level or an exam draws from, so the test knows the tasks. */
function fixSeed(now: number) {
    vi.spyOn(Date, "now").mockReturnValue(now);
    vi.spyOn(Math, "random").mockReturnValue(0);
}

describe("a task card", () => {
    for (const task of firstOfEachKind) {
        it(`${task.kind}: Check stays off until there is an answer, a right answer is explained`, () => {
            renderWithLanguage(<TaskCard task={task} number={1} count={1} last onDone={() => {}} />);
            if (task.kind !== "graph") expect(screen.getByRole("button", { name: "Check" })).toBeDisabled();
            solveInUi(task);
            fireEvent.click(screen.getByRole("button", { name: "Check" }));
            expect(screen.getByText("Correct!")).toBeInTheDocument();
            expect(screen.getByRole("button", { name: "Finish level" })).toBeInTheDocument();
        });
    }

    it("counts a wrong check once, shows why, and reports the mistake when moving on", () => {
        const task = allTasks.find(
            candidate => candidate.kind === "choice" && candidate.options.some(option => !option.correct && option.why),
        )!;
        if (task.kind !== "choice") throw new Error("expected a choice task");
        const reports: { mistakes: number }[] = [];
        renderWithLanguage(<TaskCard task={task} number={1} count={2} onDone={result => reports.push(result)} />);
        const radios = screen.getAllByRole("radio");
        const wrongIndex = task.options.findIndex(option => !option.correct && option.why);
        fireEvent.click(radios[wrongIndex]!);
        fireEvent.click(screen.getByRole("button", { name: "Check" }));
        fireEvent.click(screen.getByRole("button", { name: "Check" }));
        expect(screen.getByText("Not quite.")).toBeInTheDocument();
        expect(screen.getByText("1 wrong so far")).toBeInTheDocument();
        fireEvent.click(screen.getAllByRole("radio")[task.options.findIndex(option => option.correct)]!);
        fireEvent.click(screen.getByRole("button", { name: "Check" }));
        fireEvent.click(screen.getByRole("button", { name: "Next task" }));
        expect(reports).toEqual([{ mistakes: 1, hinted: false, revealed: false }]);
    });
});

describe("a level", () => {
    it("plays from the lesson to the result, saves three stars and unlocks the next level", () => {
        const entry = ALL_LEVELS[0]!;
        fixSeed(4242);
        const tasks = resolveTasks(entry.level.tasks, 4242, entry.level.id);
        renderWithLanguage(<LevelView levelId={entry.level.id} />);
        fireEvent.click(screen.getByRole("button", { name: /Start the \d+ tasks/ }));
        for (const task of tasks) {
            solveInUi(task);
            fireEvent.click(screen.getByRole("button", { name: "Check" }));
            fireEvent.click(screen.getByRole("button", { name: /Next task|Finish level/ }));
        }
        expect(screen.getByText("Level complete!")).toBeInTheDocument();
        expect(screen.getByText("Without a single wrong answer. Three stars.")).toBeInTheDocument();
        expect(progressStore.read().levels[entry.level.id]?.stars).toBe(3);
        expect(screen.getByText("Achievement: First step")).toBeInTheDocument();
        expect(screen.getByRole("link", { name: /Next:/ })).toHaveAttribute(
            "href",
            expect.stringMatching(new RegExp(`/levels/${ALL_LEVELS[1]!.level.id}/?$`)),
        );
        vi.restoreAllMocks();
    });

    it("lets the learner go back to a solved task, read-only, and forward again, also after a reload", () => {
        const entry = ALL_LEVELS[0]!;
        fixSeed(4242);
        const tasks = resolveTasks(entry.level.tasks, 4242, entry.level.id);
        const view = renderWithLanguage(<LevelView levelId={entry.level.id} />);
        fireEvent.click(screen.getByRole("button", { name: /Start the \d+ tasks/ }));
        expect(screen.queryByRole("button", { name: "Previous task" })).not.toBeInTheDocument();
        expect(screen.getByRole("button", { name: "View task 2" })).toBeDisabled();
        for (const task of tasks.slice(0, 2)) {
            solveInUi(task);
            fireEvent.click(screen.getByRole("button", { name: "Check" }));
            fireEvent.click(screen.getByRole("button", { name: "Next task" }));
        }

        fireEvent.click(screen.getByRole("button", { name: "Previous task" }));
        const review = screen.getByText("Already solved").closest("section")!;
        expect(within(review).getByText(`Task 2 of ${tasks.length}`)).toBeInTheDocument();
        expect(within(review).queryByRole("button", { name: "Check" })).not.toBeInTheDocument();
        fireEvent.click(within(review).getByRole("button", { name: "Previous task" }));
        expect(screen.getByText("Already solved").closest("section")).toHaveTextContent("Task 1 of");
        fireEvent.click(screen.getByRole("button", { name: "View task 3" }));
        expect(screen.queryByText("Already solved")).not.toBeInTheDocument();

        // After a reload the solved tasks can still be looked at.
        view.unmount();
        renderWithLanguage(<LevelView levelId={entry.level.id} />);
        fireEvent.click(screen.getByRole("button", { name: "View task 1" }));
        expect(screen.getByText("Already solved").closest("section")).toHaveTextContent("Task 1 of");

        // Going back and forth changed nothing about the run: finishing it still gives three stars.
        fireEvent.click(screen.getByRole("button", { name: "View task 3" }));
        for (const task of tasks.slice(2)) {
            solveInUi(task);
            fireEvent.click(screen.getByRole("button", { name: "Check" }));
            fireEvent.click(screen.getByRole("button", { name: /Next task|Finish level/ }));
        }
        expect(progressStore.read().levels[entry.level.id]?.stars).toBe(3);
        vi.restoreAllMocks();
    });

    it("offers the solution after two wrong checks and then counts the task as missed", () => {
        const task = allTasks.find(candidate => candidate.kind === "number")!;
        const reports: { mistakes: number; revealed: boolean }[] = [];
        renderWithLanguage(<TaskCard task={task} number={1} count={2} onDone={result => reports.push(result)} />);
        const field = screen.getAllByRole("textbox")[0]!;
        for (const wrong of ["-99999", "-99998"]) {
            fireEvent.change(field, { target: { value: wrong } });
            fireEvent.click(screen.getByRole("button", { name: "Check" }));
        }
        fireEvent.click(screen.getByRole("button", { name: "Show the solution" }));
        expect(screen.getByText("Solution shown")).toBeInTheDocument();
        fireEvent.click(screen.getByRole("button", { name: "Next task" }));
        expect(reports[0]).toMatchObject({ revealed: true, mistakes: 3 });
    });

    it("shows a lock for a level whose predecessor is not done, and opens it on request", () => {
        const locked = ALL_LEVELS[3]!;
        renderWithLanguage(<LevelView levelId={locked.level.id} />);
        expect(screen.getByText("This level is still locked")).toBeInTheDocument();
        fireEvent.click(screen.getByRole("button", { name: "Open it anyway" }));
        expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent(locked.level.title.en);
    });
});

describe("an exam", () => {
    it("is answered without feedback, graded at the end, and recorded", () => {
        const course = COURSES[0]!;
        // The sheet is drawn from the clock; fixing it lets the test know which tasks come up.
        fixSeed(1234);
        const sheet = drawExam(course, 1234);
        renderWithLanguage(<ExamRunner courseId={course.id} />);
        fireEvent.click(screen.getByRole("button", { name: "Start the exam" }));
        sheet.forEach((entry, step) => {
            expect(screen.queryByText("Correct!")).not.toBeInTheDocument();
            solveInUi(entry.task);
            fireEvent.click(screen.getByRole("button", { name: step === sheet.length - 1 ? /Finish/ : "Next" }));
        });
        expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("Exam passed!");
        expect(screen.getByText("100%")).toBeInTheDocument();
        expect(JSON.parse(localStorage.getItem("math-mastery-exams")!)[course.id]).toMatchObject({
            passed: true,
            attempts: 1,
            bestSolved: EXAM_SIZE,
            total: EXAM_SIZE,
        });
        expect(progressStore.read().exams?.[course.id]?.percent).toBe(100);
        // Passed, but the levels are not done: the certificate waits for them.
        expect(screen.getByText(/Finish the remaining \d+ levels/)).toBeInTheDocument();
        expect(screen.queryByText("Your certificate")).not.toBeInTheDocument();
        vi.restoreAllMocks();
    });

    it("hands out the certificate once every level is done and the exam is passed", () => {
        const course = COURSES[0]!;
        for (const level of course.levels) progressStore.complete(level.id, 3);
        fixSeed(99);
        const sheet = drawExam(course, 99);
        renderWithLanguage(<ExamRunner courseId={course.id} />);
        fireEvent.click(screen.getByRole("button", { name: "Start the exam" }));
        sheet.forEach((entry, step) => {
            solveInUi(entry.task);
            fireEvent.click(screen.getByRole("button", { name: step === sheet.length - 1 ? /Finish/ : "Next" }));
        });
        expect(screen.getByText("Your certificate")).toBeInTheDocument();
        expect(screen.getByLabelText(/Name on the certificate/)).toBeInTheDocument();
        vi.restoreAllMocks();
    });
});

describe("the home page", () => {
    it("lets both hero columns shrink, so the demo graph never widens the page on a phone", () => {
        const { container } = render(
            <LanguageProvider>
                <Hero />
            </LanguageProvider>,
        );
        const grid = container.querySelector("section")!;
        expect(grid.className).toContain("grid");
        for (const column of Array.from(grid.children)) expect(column.className).toContain("min-w-0");
        cleanup();
    });
});

describe("the app config", () => {
    it("is registered under the id the hub and the Worker use", () => {
        expect(mathApp.id).toBe("math");
        expect(mathApp.accountApp).toBe("math");
        expect(mathApp.storageKeys.progress).toBe("math-mastery-progress");
    });
});
