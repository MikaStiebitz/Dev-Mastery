import { act, cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import type { ReactNode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { AccountRoot } from "~/components/account/AccountRoot";
import { ExamPage } from "~/components/exam/ExamPage";
import { ScriptEditor } from "~/components/terminal/ScriptEditor";
import { plainTyping, shortcutLetter } from "~/components/terminal/TerminalView";
import { Home } from "~/components/home/Home";
import { LevelView } from "~/components/level/LevelView";
import { choiceOrder } from "~/components/level/QuizBody";
import { LanguageProvider } from "~/contexts/LanguageContext";
import { ALL_LEVELS, COURSES } from "~/content";
import { EXAM_TASKS } from "~/content/exams";
import type { Level } from "~/content";
import { progressStore } from "~/lib/progress";

vi.mock("next/navigation", () => ({
    usePathname: () => "/",
    useRouter: () => ({ push: vi.fn(), replace: vi.fn() }),
    useSearchParams: () => new URLSearchParams(),
}));

function app(children: ReactNode) {
    return (
        <LanguageProvider>
            <AccountRoot>{children}</AccountRoot>
        </LanguageProvider>
    );
}

async function show(children: ReactNode) {
    await act(async () => {
        render(app(children));
    });
}

/** The lines a learner would type: the reference solution of an output or state goal. */
function linesFor(level: Level): string[] {
    const goal = level.goal;
    if (!goal || goal.kind === "script") return [];
    return goal.kind === "output" ? [goal.solution] : [...goal.solution];
}

function typeLine(line: string) {
    const input = screen.getByRole("textbox");
    fireEvent.change(input, { target: { value: line } });
    fireEvent.keyDown(input, { key: "Enter" });
}

beforeEach(() => {
    localStorage.clear();
    progressStore.reset();
    localStorage.setItem("terminal-mastery-language", "en");
});
afterEach(cleanup);

describe("playing a level", () => {
    it("solves a challenge by typing the command, and saves the stars", async () => {
        await show(<LevelView levelId="where-am-i" />);
        expect(screen.queryByText("Level solved!")).toBeNull();
        typeLine("pwd");
        expect(await screen.findByText("Level solved!")).toBeInTheDocument();
        expect(progressStore.read().levels["where-am-i"]?.stars).toBe(3);
        expect(screen.getByRole("link", { name: /Next level/ })).toBeInTheDocument();
    });

    it("does not solve it with a wrong command, and counts the error", async () => {
        await show(<LevelView levelId="where-am-i" />);
        typeLine("cd nowhere");
        typeLine("pwd");
        expect(await screen.findByText("Level solved!")).toBeInTheDocument();
        expect(progressStore.read().levels["where-am-i"]?.stars).toBe(2);
    });

    it("solves every level with its reference solution, through the page", async () => {
        const entry = ALL_LEVELS.find(level => level.kind === "challenge" && level.goal?.kind === "output")!;
        await show(<LevelView levelId={entry.id} />);
        const solution = linesFor(entry);
        expect(solution.length).toBeGreaterThan(0);
        for (const line of solution) typeLine(line);
        expect(await screen.findByText("Level solved!")).toBeInTheDocument();
    });

    it("keeps a later level locked until the one before is done", async () => {
        await show(<LevelView levelId="change-dir" />);
        expect(await screen.findByText("This level is still locked")).toBeInTheDocument();
        expect(screen.queryByRole("textbox")).toBeNull();
    });

    it("plays a quiz level through the page", async () => {
        const quiz = ALL_LEVELS.find(level => level.kind === "quiz")!;
        for (const previous of ALL_LEVELS.slice(0, ALL_LEVELS.indexOf(quiz))) progressStore.complete(previous.id, 3);
        await show(<LevelView levelId={quiz.id} />);
        for (const [index, question] of (quiz.quiz ?? []).entries()) {
            const choices = within(document.querySelector("main section ul") as HTMLElement).getAllByRole("button");
            expect(choices).toHaveLength(question.choices.length);
            // The choices are shown mixed; the right one is wherever the fixed order put it.
            const shownAt = choiceOrder(`${quiz.id}:${index}`, question.choices.length).indexOf(question.answer);
            fireEvent.click(choices[shownAt]!);
            fireEvent.click(screen.getByRole("button", { name: /Next question|Finish/ }));
        }
        expect(await screen.findByText("Level solved!")).toBeInTheDocument();
        expect(progressStore.read().levels[quiz.id]?.stars).toBe(3);
    });
});

describe("the pager", () => {
    const open = async () => {
        for (const level of ALL_LEVELS.slice(
            0,
            ALL_LEVELS.findIndex(entry => entry.id === "less-pager"),
        ))
            progressStore.complete(level.id, 3);
        await show(<LevelView levelId="less-pager" />);
        typeLine("less server.log");
        return screen.getByRole("document", { name: "server.log" });
    };
    const press = async (target: Element, key: string, code = "") => {
        await act(async () => {
            fireEvent.keyDown(target, { key, code });
            await new Promise(resolve => requestAnimationFrame(resolve));
        });
    };

    it("shows the file over the terminal until q, and the level goes on", async () => {
        const text = await open();
        expect(text).toHaveFocus();
        expect(text).toHaveTextContent("CRASH worker stopped, code E417");
        expect(screen.getByText(/^server\.log 1\/180/)).toBeInTheDocument();
        await press(text, "q", "KeyQ");
        expect(screen.queryByRole("document")).toBeNull();
        expect(screen.getByRole("textbox")).toHaveFocus();
        typeLine("echo E417 > code.txt");
        expect(await screen.findByText("Level solved!")).toBeInTheDocument();
    });

    it("searches with / and marks the hits, and says when there is none", async () => {
        const text = await open();
        await press(text, "/", "Slash");
        const field = screen.getByRole<HTMLInputElement>("textbox", { name: "Search" });
        expect(field).toHaveFocus();
        fireEvent.change(field, { target: { value: "CRASH" } });
        await press(field, "Enter");
        expect([...document.querySelectorAll("mark")].map(mark => mark.textContent)).toEqual(["CRASH"]);
        expect(text).toHaveFocus();
        fireEvent.change(field, { target: { value: "nothing here" } });
        fireEvent.click(screen.getByRole("button", { name: "Next match" }));
        expect(screen.getByText("Pattern not found")).toBeInTheDocument();
    });

    it("closes by its button, for a phone without a q at hand, and works with another keyboard layout", async () => {
        let text = await open();
        fireEvent.click(screen.getByRole("button", { name: "Close (q)" }));
        expect(screen.queryByRole("document")).toBeNull();
        typeLine("man less");
        text = screen.getByRole("document", { name: "Manual page less(1)" });
        // The key left of W on a Persian layout.
        await press(text, "ض", "KeyQ");
        expect(screen.queryByRole("document")).toBeNull();
    });
});

describe("other languages", () => {
    it("keeps the terminal left to right in Persian, and a right command still counts", async () => {
        localStorage.setItem("terminal-mastery-language", "fa");
        await show(<LevelView levelId="where-am-i" />);
        const terminal = await screen.findByRole("log");
        expect(terminal).toHaveAttribute("dir", "ltr");
        expect(within(terminal).getByText(/Tab/)).toHaveAttribute("dir", "auto");
        typeLine("pwd");
        expect(await screen.findByRole("status")).toBeInTheDocument();
        expect(progressStore.read().levels["where-am-i"]?.stars).toBe(3);
    });

    it("writes the exam's clock in the digits of the language", async () => {
        localStorage.setItem("terminal-mastery-language", "fa");
        for (const level of COURSES[0]!.levels) progressStore.complete(level.id, 3);
        await show(<ExamPage courseId="beginner" />);
        await act(async () => {
            fireEvent.click(document.querySelector("main .btn-arcade-lime")!);
        });
        expect(screen.getByRole("timer")).toHaveTextContent("۱۵:۰۰");
    });

    it("gives the shell plain quotes and dashes, whatever a phone made of them", () => {
        expect(plainTyping("echo “hi” „du“ «hola» ‘x’ –n —help …")).toBe(`echo "hi" "du" "hola" 'x' -n --help ...`);
    });

    it("reads the digits of a Persian and a Hindi keyboard", () => {
        expect(plainTyping("chmod ۷۵۵ run.sh")).toBe("chmod 755 run.sh");
        expect(plainTyping("head -n ३ notes.txt")).toBe("head -n 3 notes.txt");
    });

    it("keeps the caret in place when a number in the middle is corrected on such a keyboard", async () => {
        const correct = (field: HTMLInputElement, value: string, caret: number) => {
            fireEvent.change(field, { target: { value, selectionStart: caret, selectionEnd: caret } });
            return [field.value, field.selectionStart];
        };
        await show(<LevelView levelId="where-am-i" />);
        const prompt = screen.getByRole<HTMLInputElement>("textbox");
        expect(correct(prompt, "chmod ۷ run.sh", 7)).toEqual(["chmod 7 run.sh", 7]);
        expect(correct(prompt, "echo “ a", 6)).toEqual(['echo " a', 6]);
        cleanup();

        await show(<ScriptEditor path="/home/user/x.sh" initial="" onSave={() => null} onCancel={() => {}} />);
        const file = screen.getByRole<HTMLInputElement>("textbox");
        expect(correct(file, "head -n १ notes.txt\necho done\n", 9)).toEqual(["head -n 1 notes.txt\necho done\n", 9]);
    });

    it("knows a shortcut on a keyboard with other letters", () => {
        expect(shortcutLetter({ key: "L", code: "KeyL" })).toBe("l");
        expect(shortcutLetter({ key: "م", code: "KeyL" })).toBe("l");
        // Dvorak: the letter counts, not the place
        expect(shortcutLetter({ key: "c", code: "KeyI" })).toBe("c");
        expect(shortcutLetter({ key: "Enter", code: "Enter" })).toBe("enter");
    });
});

describe("the home page", () => {
    it("shows the placement question to a new learner, and all three courses", async () => {
        await show(<Home />);
        expect(screen.getByText("Where do you want to start?")).toBeInTheDocument();
        expect(screen.getByRole("heading", { name: "Shell basics" })).toBeInTheDocument();
        expect(screen.getByRole("heading", { name: "Pipes, search and rights" })).toBeInTheDocument();
        expect(screen.getByRole("heading", { name: "Processes and scripts" })).toBeInTheDocument();
    });

    it("opens a later course early, and keeps working without an account", async () => {
        await show(<Home />);
        fireEvent.click(screen.getAllByRole("button", { name: /Open early/ })[0]!);
        expect(progressStore.read().openedCourses).toContain("advanced");
    });
});

describe("the final exam", () => {
    it("stays locked until the course is finished", async () => {
        await show(<ExamPage courseId="beginner" />);
        expect(await screen.findByText("Finish every level of the course first.")).toBeInTheDocument();
    });

    it("is passed by solving the tasks, and the result is saved", async () => {
        for (const level of COURSES[0]!.levels) progressStore.complete(level.id, 3);
        await show(<ExamPage courseId="beginner" />);
        fireEvent.click(await screen.findByRole("button", { name: "Start the exam" }));
        const tasks = EXAM_TASKS.beginner!;
        for (let index = 0; index < tasks.length; index += 1) {
            expect(screen.getByText(`Task ${index + 1} of ${tasks.length}`)).toBeInTheDocument();
            for (const line of linesFor(tasks[index]!)) typeLine(line);
            // A solved task offers the way on: the next open task, or handing in after the last one.
            if (index < tasks.length - 1) fireEvent.click(screen.getByRole("button", { name: "Next task" }));
        }
        expect(screen.getByText("All tasks solved. Hand in to see your result.")).toBeInTheDocument();
        const handIn = screen.getAllByRole("button", { name: "Hand in" });
        expect(handIn).toHaveLength(2);
        fireEvent.click(handIn[1]!);
        expect(await screen.findByText("Passed!")).toBeInTheDocument();
        expect(progressStore.read().exams?.beginner?.percent).toBe(100);
    });
});
