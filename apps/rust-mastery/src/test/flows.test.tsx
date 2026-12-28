import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { rustApp } from "~/app.config";
import { Diagnostic } from "~/components/code/Diagnostic";
import { ExamRunner } from "~/components/exam/ExamRunner";
import { Hero } from "~/components/home/Hero";
import { LevelView } from "~/components/LevelView";
import { TaskCard } from "~/components/tasks/TaskCard";
import { LanguageProvider } from "~/contexts/LanguageContext";
import { ALL_LEVELS, COURSES } from "~/content/courses";
import type { FixTask } from "~/content/types";
import { drawExam, EXAM_SIZE } from "~/lib/exam";
import { progressStore } from "~/lib/progress";

import { solveInUi } from "./ui";

function renderWithLanguage(node: React.ReactNode) {
    return render(<LanguageProvider>{node}</LanguageProvider>);
}

beforeEach(() => {
    localStorage.clear();
    sessionStorage.clear();
    progressStore.reset();
});
afterEach(cleanup);

const firstOfEachKind = (() => {
    const seen = new Map<string, (typeof ALL_LEVELS)[number]["level"]["tasks"][number]>();
    for (const entry of ALL_LEVELS)
        for (const task of entry.level.tasks) if (!seen.has(task.kind)) seen.set(task.kind, task);
    return [...seen.values()];
})();

/** A text as the page shows it: code stands in a chip instead of between backticks. */
const unmarked = (text: string) => text.replaceAll("`", "");

describe("code in an answer and under an example", () => {
    it("stands in code type, without its backticks", () => {
        const task = ALL_LEVELS.flatMap(entry => entry.level.tasks).find(
            candidate =>
                candidate.kind === "choice" &&
                candidate.options.some(option => typeof option.label !== "string" && option.label.en.includes("`")),
        )!;
        renderWithLanguage(<TaskCard task={task} number={1} count={1} onDone={() => {}} />);
        const group = screen.getByRole("radiogroup");
        expect(group.textContent).not.toContain("`");
        expect(group.querySelector("code")).not.toBeNull();
    });

    it("says under the compiler's message where it comes from", () => {
        renderWithLanguage(<LevelView levelId="ownership-move" />);
        fireEvent.click(screen.queryByRole("button", { name: "Open it anyway" }) ?? document.body);
        const caption = screen.getByText(/^The message for uncommenting the/);
        expect(caption).toHaveTextContent("The message for uncommenting the println!: it names where the value moved.");
        expect(caption.closest("figure")).toHaveTextContent("error[E0382]");
    });
});

describe("a message's heading", () => {
    it("names Cargo for what Cargo prints itself, and rustc for the compiler's errors", () => {
        const tasks = ALL_LEVELS.find(entry => entry.level.id === "cargo-crates")!.level.tasks;
        const manifest = tasks.find(task => task.kind === "lines")!;
        const derive = tasks.find(task => task.kind === "fix")!;
        if (manifest.kind !== "lines" || derive.kind !== "fix") throw new Error("expected a lines and a fix task");

        renderWithLanguage(<Diagnostic message={manifest.error} />);
        expect(screen.getByText("cargo says")).toBeInTheDocument();
        cleanup();
        renderWithLanguage(<Diagnostic message={derive.error} />);
        expect(screen.getByText("rustc says")).toBeInTheDocument();
        // A version Cargo cannot find, a manifest it cannot read and a key it does not know.
        for (const option of derive.options.filter(option => option.message)) {
            cleanup();
            renderWithLanguage(<Diagnostic message={option.message!} />);
            expect(screen.getByText("cargo says")).toBeInTheDocument();
        }
    });
});

describe("a task card", () => {
    for (const task of firstOfEachKind) {
        it(`${task.kind}: Check stays off until there is an answer, a right answer is explained`, () => {
            renderWithLanguage(<TaskCard task={task} number={1} count={1} last onDone={() => {}} />);
            if (task.kind !== "arrange") expect(screen.getByRole("button", { name: "Check" })).toBeDisabled();
            solveInUi(task);
            fireEvent.click(screen.getByRole("button", { name: "Check" }));
            expect(screen.getByText("Correct!")).toBeInTheDocument();
            expect(screen.getByRole("button", { name: "Finish level" })).toBeInTheDocument();
        });
    }

    it("counts a wrong check once, shows why, and reports the mistake when moving on", () => {
        const task = ALL_LEVELS.flatMap(entry => entry.level.tasks).find(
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
        expect(reports).toEqual([{ mistakes: 1, hinted: false }]);
    });
});

describe("feedback and help on a task", () => {
    const tasks = ALL_LEVELS.flatMap(entry => entry.level.tasks);

    it("offers a hint on every kind of task and moves the focus to it", () => {
        for (const task of firstOfEachKind) {
            renderWithLanguage(<TaskCard task={task} number={1} count={1} onDone={() => {}} />);
            fireEvent.click(screen.getByRole("button", { name: "Hint" }));
            expect(screen.queryByRole("button", { name: "Hint" })).not.toBeInTheDocument();
            expect(document.activeElement?.textContent).toContain("Hint:");
            cleanup();
        }
    });

    it("names the wrong line and says why it is fine", () => {
        const task = tasks.find(candidate => candidate.kind === "lines" && candidate.wrong)!;
        if (task.kind !== "lines") throw new Error("expected a lines task");
        const line = Number(Object.keys(task.wrong!)[0]);
        renderWithLanguage(<TaskCard task={task} number={1} count={1} onDone={() => {}} />);
        fireEvent.click(screen.getByRole("button", { name: `Line ${line}` }));
        fireEvent.click(screen.getByRole("button", { name: "Check" }));
        expect(screen.getByText(`Line ${line} is not it.`)).toBeInTheDocument();
        expect(screen.getByText("Not quite.").parentElement?.parentElement?.textContent).toContain(
            task.wrong![line]!.en.replace(/`/g, ""),
        );
    });

    it("says why a word of the word bank does not fit", () => {
        const task = tasks.find(
            candidate => candidate.kind === "blank" && candidate.blanks.length === 1 && candidate.wrong,
        )!;
        if (task.kind !== "blank") throw new Error("expected a blank task");
        const word = Object.keys(task.wrong!)[0]!;
        renderWithLanguage(<TaskCard task={task} number={1} count={1} onDone={() => {}} />);
        fireEvent.change(screen.getByLabelText("Gap 1"), { target: { value: word } });
        fireEvent.click(screen.getByRole("button", { name: "Check" }));
        expect(screen.getByText("That does not fit the gap.")).toBeInTheDocument();
        expect(screen.getByText("Not quite.").parentElement?.parentElement?.textContent).toContain(
            task.wrong![word]!.en.replace(/`/g, ""),
        );
    });

    it("says how far a wrong order already holds", () => {
        const task = tasks.find(candidate => candidate.kind === "arrange")!;
        renderWithLanguage(<TaskCard task={task} number={1} count={1} onDone={() => {}} />);
        fireEvent.click(screen.getByRole("button", { name: "Check" }));
        expect(screen.getByText(/The first line is in place|The first \d+ lines are in place/)).toBeInTheDocument();
    });

    it("keeps the focus on a line moved to the top, where its Up button does nothing", () => {
        const task = tasks.find(candidate => candidate.kind === "arrange")!;
        if (task.kind !== "arrange") throw new Error("expected an arrange task");
        renderWithLanguage(<TaskCard task={task} number={1} count={1} onDone={() => {}} />);
        const up = screen.getByRole("button", { name: "Move line 2 up" });
        up.focus();
        fireEvent.click(up);
        expect(up).toHaveAccessibleName("Move line 1 up");
        expect(up).toHaveAttribute("aria-disabled", "true");
        expect(up).not.toBeDisabled();
        const order = () => screen.getAllByRole("listitem").map(item => item.textContent);
        const before = order();
        fireEvent.click(up);
        expect(order()).toEqual(before);
    });

    it("moves through the options with the arrow keys, like radio buttons", () => {
        const task = tasks.find(candidate => candidate.kind === "choice")!;
        renderWithLanguage(<TaskCard task={task} number={1} count={1} onDone={() => {}} />);
        const group = screen.getByRole("radiogroup");
        expect(group).toHaveAccessibleName();
        const radios = within(group).getAllByRole("radio");
        expect(radios.map(radio => radio.tabIndex)).toEqual([0, ...radios.slice(1).map(() => -1)]);
        fireEvent.keyDown(group, { key: "ArrowDown" });
        expect(radios[0]).toHaveAttribute("aria-checked", "true");
        fireEvent.keyDown(group, { key: "ArrowDown" });
        expect(radios[1]).toHaveAttribute("aria-checked", "true");
        expect(document.activeElement).toBe(radios[1]);
        expect(radios[1]!.tabIndex).toBe(0);
        fireEvent.keyDown(group, { key: "End" });
        expect(radios.at(-1)).toHaveAttribute("aria-checked", "true");
    });
});

describe("a level", () => {
    it("plays from the lesson to the result, saves three stars and unlocks the next level", () => {
        const entry = ALL_LEVELS[0]!;
        renderWithLanguage(<LevelView levelId={entry.level.id} />);
        fireEvent.click(screen.getByRole("button", { name: /Start the \d+ tasks/ }));
        for (const task of entry.level.tasks) {
            solveInUi(task);
            fireEvent.click(screen.getByRole("button", { name: "Check" }));
            fireEvent.click(screen.getByRole("button", { name: /Next task|Finish level/ }));
        }
        expect(screen.getByText("Level complete!")).toBeInTheDocument();
        expect(screen.getByText("Without a single wrong answer. Three stars.")).toBeInTheDocument();
        expect(progressStore.read().levels[entry.level.id]?.stars).toBe(3);
        expect(screen.getByText("Achievement: Hello, Cargo")).toBeInTheDocument();
        expect(screen.getByRole("link", { name: /Next:/ })).toHaveAttribute(
            "href",
            expect.stringMatching(new RegExp(`/levels/${ALL_LEVELS[1]!.level.id}/?$`)),
        );
    });

    it("comes back to the same task after a reload, with the mistakes made so far", () => {
        const entry = ALL_LEVELS[0]!;
        const first = entry.level.tasks[0]!;
        if (first.kind !== "choice") throw new Error("expected a choice task first");
        const view = renderWithLanguage(<LevelView levelId={entry.level.id} />);
        fireEvent.click(screen.getByRole("button", { name: /Start the \d+ tasks/ }));
        expect(document.activeElement).toBe(screen.getByRole("heading", { level: 2 }));
        fireEvent.click(screen.getAllByRole("radio")[first.options.findIndex(option => !option.correct)]!);
        fireEvent.click(screen.getByRole("button", { name: "Check" }));
        solveInUi(first);
        fireEvent.click(screen.getByRole("button", { name: "Check" }));
        fireEvent.click(screen.getByRole("button", { name: "Next task" }));
        expect(screen.getByText("Task 2 of 5")).toBeInTheDocument();
        view.unmount();

        renderWithLanguage(<LevelView levelId={entry.level.id} />);
        expect(screen.getByText("Task 2 of 5")).toBeInTheDocument();
        for (const task of entry.level.tasks.slice(1)) {
            solveInUi(task);
            fireEvent.click(screen.getByRole("button", { name: "Check" }));
            fireEvent.click(screen.getByRole("button", { name: /Next task|Finish level/ }));
        }
        expect(screen.getByText("One wrong answer on the way. Replay for three stars.")).toBeInTheDocument();
        expect(progressStore.read().levels[entry.level.id]?.stars).toBe(2);
        expect(sessionStorage.getItem("rust-mastery-level-run")).toBeNull();
    });

    it("keeps the task as it is while the lesson is read again", () => {
        const entry = ALL_LEVELS[0]!;
        const first = entry.level.tasks[0]!;
        if (first.kind !== "choice") throw new Error("expected a choice task first");
        renderWithLanguage(<LevelView levelId={entry.level.id} />);
        fireEvent.click(screen.getByRole("button", { name: /Start the \d+ tasks/ }));
        fireEvent.click(screen.getAllByRole("radio")[first.options.findIndex(option => !option.correct)]!);
        fireEvent.click(screen.getByRole("button", { name: "Check" }));
        fireEvent.click(screen.getByRole("button", { name: "Read the lesson again" }));
        fireEvent.click(screen.getByRole("button", { name: "Back to task 1" }));
        expect(screen.getByText("1 wrong so far")).toBeInTheDocument();
    });

    it("lets the learner go back to a solved task, read-only, and forward again without losing the task in progress", () => {
        const entry = ALL_LEVELS[0]!;
        const [first, second] = entry.level.tasks;
        if (first?.kind !== "choice" || second?.kind !== "choice") throw new Error("expected two choice tasks first");
        renderWithLanguage(<LevelView levelId={entry.level.id} />);
        fireEvent.click(screen.getByRole("button", { name: /Start the \d+ tasks/ }));
        // Nothing to go back to on the first task, and later tasks cannot be jumped to.
        expect(screen.queryByRole("button", { name: "Previous task" })).not.toBeInTheDocument();
        expect(screen.getByRole("button", { name: "View task 2" })).toBeDisabled();
        solveInUi(first);
        fireEvent.click(screen.getByRole("button", { name: "Check" }));
        fireEvent.click(screen.getByRole("button", { name: "Next task" }));

        // A wrong check on task 2, then back to task 1.
        fireEvent.click(screen.getAllByRole("radio")[second.options.findIndex(option => !option.correct)]!);
        fireEvent.click(screen.getByRole("button", { name: "Check" }));
        expect(screen.getByText("1 wrong so far")).toBeInTheDocument();
        fireEvent.click(screen.getByRole("button", { name: "Previous task" }));
        const review = screen.getByText("Already solved").closest("section")!;
        expect(within(review).getByText("Task 1 of 5")).toBeInTheDocument();
        expect(within(review).getByText("Correct!")).toBeInTheDocument();
        // The solved answer is shown and cannot be changed or checked again.
        const radios = within(review).getAllByRole("radio");
        expect(radios[first.options.findIndex(option => option.correct)]).toHaveAttribute("aria-checked", "true");
        expect(within(review).queryByRole("button", { name: "Check" })).not.toBeInTheDocument();
        expect(document.activeElement?.id).toBe(`task-${first.id}-review`);

        // Forward again: task 2 is as it was, with its wrong check still counted.
        fireEvent.click(within(review).getByRole("button", { name: "Next task" }));
        expect(screen.queryByText("Already solved")).not.toBeInTheDocument();
        expect(document.activeElement?.id).toBe(`task-${second.id}`);
        expect(screen.getByText("1 wrong so far")).toBeInTheDocument();
        for (const task of entry.level.tasks.slice(1)) {
            solveInUi(task);
            fireEvent.click(screen.getByRole("button", { name: "Check" }));
            fireEvent.click(screen.getByRole("button", { name: /Next task|Finish level/ }));
        }
        // Looking back changed neither the mistakes nor the stars.
        expect(screen.getByText("One wrong answer on the way. Replay for three stars.")).toBeInTheDocument();
        expect(progressStore.read().levels[entry.level.id]?.stars).toBe(2);
    });

    it("can still go back to solved tasks after a reload", () => {
        const entry = ALL_LEVELS[0]!;
        const [first, second] = entry.level.tasks;
        const view = renderWithLanguage(<LevelView levelId={entry.level.id} />);
        fireEvent.click(screen.getByRole("button", { name: /Start the \d+ tasks/ }));
        for (const task of [first!, second!]) {
            solveInUi(task);
            fireEvent.click(screen.getByRole("button", { name: "Check" }));
            fireEvent.click(screen.getByRole("button", { name: "Next task" }));
        }
        view.unmount();

        renderWithLanguage(<LevelView levelId={entry.level.id} />);
        expect(screen.getByText("Task 3 of 5")).toBeInTheDocument();
        expect(screen.getByRole("button", { name: "View task 4" })).toBeDisabled();
        fireEvent.click(screen.getByRole("button", { name: "View task 2" }));
        const review = screen.getByText("Already solved").closest("section")!;
        expect(within(review).getByText("Task 2 of 5")).toBeInTheDocument();
        fireEvent.click(within(review).getByRole("button", { name: "Previous task" }));
        expect(screen.getByText("Already solved").closest("section")).toHaveTextContent("Task 1 of 5");
    });

    it("shows a lock for a level whose predecessor is not done, and opens it on request", () => {
        const locked = ALL_LEVELS[3]!;
        renderWithLanguage(<LevelView levelId={locked.level.id} />);
        expect(screen.getByText("This level is still locked")).toBeInTheDocument();
        fireEvent.click(screen.getByRole("button", { name: "Open it anyway" }));
        expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent(locked.level.title.en);
    });

    it("names the course before it on the lock of a course's first level", () => {
        renderWithLanguage(<LevelView levelId={COURSES[1]!.levels[0]!.id} />);
        expect(screen.getByText(`Finish "${COURSES[0]!.title.en}" first`, { exact: false })).toBeInTheDocument();
    });
});

describe("an exam", () => {
    it("is answered without feedback, graded at the end, and recorded", () => {
        const course = COURSES[0]!;
        // The sheet is drawn from the clock; fixing it lets the test know which tasks come up.
        vi.spyOn(Date, "now").mockReturnValue(1234);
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
        expect(JSON.parse(localStorage.getItem("rust-mastery-exams")!)[course.id]).toMatchObject({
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

    it("survives a reload: the same sheet, the answers so far and the open task come back", () => {
        const course = COURSES[0]!;
        vi.spyOn(Date, "now").mockReturnValue(77);
        const sheet = drawExam(course, 77);
        const view = renderWithLanguage(<ExamRunner courseId={course.id} />);
        fireEvent.click(screen.getByRole("button", { name: "Start the exam" }));
        solveInUi(sheet[0]!.task);
        fireEvent.click(screen.getByRole("button", { name: "Next" }));
        expect(screen.getByText(`Task 2 of ${EXAM_SIZE} · 1 answered`)).toBeInTheDocument();
        view.unmount();

        renderWithLanguage(<ExamRunner courseId={course.id} />);
        expect(screen.getByText(`Task 2 of ${EXAM_SIZE} · 1 answered`)).toBeInTheDocument();
        expect(screen.getByRole("status")).toHaveTextContent("Your answers are still here.");
        sheet.slice(1).forEach((entry, step) => {
            solveInUi(entry.task);
            fireEvent.click(screen.getByRole("button", { name: step === sheet.length - 2 ? /Finish/ : "Next" }));
        });
        expect(screen.getByText("100%")).toBeInTheDocument();
        expect(sessionStorage.getItem("rust-mastery-exam-run")).toBeNull();
        vi.restoreAllMocks();
    });

    it("reviews a wrong task with the given answer, the right answer and the explanation", () => {
        const course = COURSES[0]!;
        vi.spyOn(Date, "now").mockReturnValue(5);
        const sheet = drawExam(course, 5);
        renderWithLanguage(<ExamRunner courseId={course.id} />);
        fireEvent.click(screen.getByRole("button", { name: "Start the exam" }));
        for (let step = 0; step < sheet.length - 1; step += 1)
            fireEvent.click(screen.getByRole("button", { name: "Next" }));
        fireEvent.click(screen.getByRole("button", { name: /Finish with \d+ unanswered/ }));
        expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("Not passed yet");
        expect(document.activeElement).toBe(screen.getByRole("heading", { level: 1 }));
        expect(screen.getAllByText("Not answered")).toHaveLength(
            sheet.filter(entry => entry.task.kind !== "arrange").length,
        );
        expect(screen.getAllByText("The right answer")).toHaveLength(sheet.length);
        const choice = sheet.findIndex(entry => entry.task.kind === "choice");
        const review = screen.getAllByRole("listitem").filter(item => item.querySelector("details"))[choice]!;
        const checked = within(review).getByRole("radio", { checked: true });
        const task = sheet[choice]!.task;
        if (task.kind !== "choice") throw new Error("expected a choice task");
        const right = task.options.find(option => option.correct)!.label;
        expect(checked).toHaveTextContent(typeof right === "string" ? right.split("\n")[0]! : unmarked(right.en));
        vi.restoreAllMocks();
    });

    it("names a change that deletes lines in the review", () => {
        const course = COURSES[0]!;
        vi.spyOn(Date, "now").mockReturnValue(5);
        const sheet = drawExam(course, 5);
        const at = sheet.findIndex(entry => entry.task.kind === "fix");
        const task = sheet[at]!.task as FixTask;
        // No level offers this change today, so the test adds it
        const options = task.options as FixTask["options"][number][];
        options.push({ code: "" });
        try {
            renderWithLanguage(<ExamRunner courseId={course.id} />);
            fireEvent.click(screen.getByRole("button", { name: "Start the exam" }));
            sheet.forEach((entry, step) => {
                if (step === at) fireEvent.click(screen.getByRole("radio", { name: "Delete these lines" }));
                fireEvent.click(screen.getByRole("button", { name: step === sheet.length - 1 ? /Finish/ : "Next" }));
            });
            const review = screen.getAllByRole("listitem").filter(item => item.querySelector("details"))[at]!;
            expect(review).toHaveTextContent("Your answer: Delete these lines");
        } finally {
            options.pop();
            vi.restoreAllMocks();
        }
    });

    it("hands out the certificate once every level is done and the exam is passed", () => {
        const course = COURSES[0]!;
        for (const level of course.levels) progressStore.complete(level.id, 3);
        vi.spyOn(Date, "now").mockReturnValue(99);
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
    it("lets both hero columns shrink, so the code sample scrolls inside its box instead of widening the page on a phone", () => {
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
        expect(rustApp.id).toBe("rust");
        expect(rustApp.accountApp).toBe("rust");
        expect(rustApp.storageKeys.progress).toBe("rust-mastery-progress");
    });
});
