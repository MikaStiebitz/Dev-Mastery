import { gradeSubmission } from "@mastery/python-engine";
import { createNodeRunner, loadPython } from "@mastery/python-engine/node";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";

import { ExamRunner } from "~/components/exam/ExamRunner";
import { LevelView } from "~/components/LevelView";
import { LanguageProvider } from "~/contexts/LanguageContext";
import { ALL_LEVELS, COURSE_EXAMS, findLevel } from "~/content";
import { progressStore } from "~/lib/progress";

vi.mock("next/navigation", () => ({
    usePathname: () => "/levels/hello-world/",
    useSearchParams: () => new URLSearchParams(),
    useRouter: () => ({ push: () => {}, replace: () => {} }),
}));

const python = vi.hoisted(() => ({
    state: { loading: false, restarting: false, failed: false },
    retry: vi.fn(),
}));

// The page's engine is a Web Worker; the test runs the same harness in Node, in real Python.
vi.mock("~/lib/engine", () => ({
    run: createNodeRunner(),
    warmUpPython: () => {},
    retryPython: python.retry,
    usePython: () => python.state,
}));

// CodeMirror is its own (lazy) chunk; a plain text box stands in for it, so a test can type.
vi.mock("~/components/Editor", () => ({
    Editor: ({ value, onChange, label }: { value: string; onChange: (value: string) => void; label: string }) => (
        <textarea aria-label={label} value={value} onChange={event => onChange(event.target.value)} />
    ),
}));

const DRAFT = "python-mastery-draft:level:";

function renderLevel(id: string, code: string | null) {
    if (code !== null) localStorage.setItem(`${DRAFT}${id}`, code);
    return render(
        <LanguageProvider>
            <LevelView levelId={id} />
        </LanguageProvider>,
    );
}

// Real Python takes a few seconds to start and each check runs several programs: on a busy machine
// that is more than the one second the queries wait by default.
const SLOW = { timeout: 20_000 };

beforeAll(async () => {
    await loadPython();
}, 120_000);
beforeEach(() => {
    localStorage.clear();
    python.state = { loading: false, restarting: false, failed: false };
    python.retry.mockClear();
});
afterEach(cleanup);

describe("a level page", () => {
    it("shows the lesson, the task and the editor", async () => {
        renderLevel("hello-world", null);
        expect(await screen.findByRole("heading", { level: 1, name: "Hello, Python" })).toBeInTheDocument();
        expect(screen.getByRole("button", { name: "Run" })).toBeInTheDocument();
        expect(screen.getByRole("button", { name: "Check" })).toBeInTheDocument();
    });

    it("runs the code and shows what it printed", async () => {
        renderLevel("hello-world", 'print("Hello, Python!")');
        fireEvent.click(await screen.findByRole("button", { name: "Run" }));
        await waitFor(() => expect(screen.getAllByText("Hello, Python!").length).toBeGreaterThan(0), SLOW);
    });

    it("checks a right answer against every test, solves the level and saves it", async () => {
        const solution = findLevel("hello-world")!.solution;
        renderLevel("hello-world", solution);
        fireEvent.click(await screen.findByRole("button", { name: "Check" }));
        expect(await screen.findByText("Level solved!", {}, SLOW)).toBeInTheDocument();
        expect(progressStore.read().levels["hello-world"]).toBeDefined();
    });

    it("shows the values a visible test starts from", async () => {
        progressStore.complete("hello-world", 3);
        renderLevel("variables", null);
        expect((await screen.findAllByText("Given")).length).toBe(2);
        expect(screen.getByText(/a = 'left'/)).toBeInTheDocument();
    });

    it("counts one failed check in the singular", async () => {
        renderLevel("hello-world", "print('no')");
        fireEvent.click(await screen.findByRole("button", { name: "Check" }));
        await waitFor(() => expect(screen.getAllByText(/^failed$/).length).toBeGreaterThan(0), SLOW);
        fireEvent.change(screen.getByLabelText("Python code"), {
            target: { value: findLevel("hello-world")!.solution },
        });
        fireEvent.click(screen.getByRole("button", { name: "Check" }));
        expect(await screen.findByText("Level solved!", {}, SLOW)).toBeInTheDocument();
        expect(screen.getByText(/1 failed check before/)).toBeInTheDocument();
    });

    it("does not leave an earlier run's output next to fresh test results", async () => {
        renderLevel("hello-world", "print('from the run')");
        fireEvent.click(await screen.findByRole("button", { name: "Run" }));
        const log = screen.getByRole("log");
        await waitFor(() => expect(log).toHaveTextContent("from the run"), SLOW);
        fireEvent.click(screen.getByRole("button", { name: "Check" }));
        await waitFor(() => expect(screen.getAllByText(/^failed$/).length).toBeGreaterThan(0), SLOW);
        expect(log).not.toHaveTextContent("from the run");
    });

    it("explains input() without input and opens the box to type it into", async () => {
        renderLevel("hello-world", "name = input()\nprint(name)");
        const box = await screen.findByLabelText(/Input for input\(\)/);
        expect(box.closest("details")).not.toHaveAttribute("open");
        fireEvent.click(screen.getByRole("button", { name: "Run" }));
        expect(await screen.findByText(/input\(\) found nothing left to read/, {}, SLOW)).toBeInTheDocument();
        expect(screen.getByText(/EOFError/)).toBeInTheDocument();
        expect(box.closest("details")).toHaveAttribute("open");
    });

    it("says that Python did not load and offers to try again, instead of an endless wait", async () => {
        python.state = { loading: false, restarting: false, failed: true };
        renderLevel("hello-world", null);
        expect(await screen.findByText(/Python could not be loaded/)).toBeInTheDocument();
        fireEvent.click(screen.getByRole("button", { name: "Try again" }));
        expect(python.retry).toHaveBeenCalledTimes(1);
    });

    it("says that Python is loading before the first run", async () => {
        python.state = { loading: true, restarting: false, failed: false };
        renderLevel("hello-world", null);
        expect(await screen.findByText(/Loading Python \(about 12 MB/)).toBeInTheDocument();
    });

    it("rejects code that only prints the visible answer, because hidden tests use other inputs", async () => {
        // A level that reads input: the program below prints the first visible test's answer for any input.
        const level = ALL_LEVELS.find(entry => entry.tests.some(test => !test.hidden && test.stdin?.length))!;
        const visible = level.tests.find(test => !test.hidden)!;
        const grade = await gradeSubmission(createNodeRunner(), level, level.solution);
        expect(grade.passed).toBe(true);
        const expected = (await createNodeRunner()({ code: level.solution, stdin: visible.stdin })).stdout.trimEnd();
        // Unlock the level: finish everything before it.
        for (const earlier of ALL_LEVELS.slice(0, ALL_LEVELS.indexOf(level))) progressStore.complete(earlier.id, 3);
        renderLevel(level.id, `print(${JSON.stringify(expected)})`);
        fireEvent.click(await screen.findByRole("button", { name: "Check" }));
        await waitFor(() => expect(screen.getAllByText(/^failed$/).length).toBeGreaterThan(0), SLOW);
        expect(screen.queryByText("Level solved!")).not.toBeInTheDocument();
        expect(progressStore.read().levels[level.id]).toBeUndefined();
    });
});

describe("an exam", () => {
    const tasks = COURSE_EXAMS.beginner;

    function renderExam() {
        for (const level of ALL_LEVELS) progressStore.complete(level.id, 3);
        return render(
            <LanguageProvider>
                <ExamRunner courseId="beginner" />
            </LanguageProvider>,
        );
    }

    it("warns before finishing with tasks nobody submitted, and only finishes on the second press", async () => {
        renderExam();
        fireEvent.click(await screen.findByRole("button", { name: "Begin the exam" }));
        expect(screen.getByRole("heading", { level: 1 })).toHaveFocus();
        fireEvent.click(screen.getByRole("button", { name: "Finish exam" }));
        expect(screen.getByRole("alert")).toHaveTextContent(/have no submitted answer yet/);
        expect(progressStore.read().exams?.beginner).toBeUndefined();
        fireEvent.click(screen.getByRole("button", { name: "Finish anyway" }));
        expect(await screen.findByRole("heading", { level: 1, name: "Not passed yet" })).toHaveFocus();
        expect(progressStore.read().exams?.beginner?.percent).toBe(0);
    });

    it("says what a submitted answer scored, on the task's button and above its tests", async () => {
        const first = tasks[0]!;
        localStorage.setItem(`python-mastery-draft:exam:${first.id}`, first.solution);
        renderExam();
        fireEvent.click(await screen.findByRole("button", { name: "Begin the exam" }));
        expect(screen.getByRole("button", { name: /^Task 1: .* no answer submitted yet\.$/ })).toBeInTheDocument();
        fireEvent.click(screen.getByRole("button", { name: "Submit answer" }));
        expect(
            await screen.findByText(`${first.tests.length} of ${first.tests.length} tests passed`, {}, SLOW),
        ).toBeInTheDocument();
        expect(
            screen.getByRole("button", {
                name: new RegExp(`^Task 1: .* ${first.points} of ${first.points} points\\.$`),
            }),
        ).toBeInTheDocument();
    });
});
