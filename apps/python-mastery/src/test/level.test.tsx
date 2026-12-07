import { gradeSubmission } from "@mastery/python-engine";
import { createNodeRunner } from "@mastery/python-engine/node";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { LevelView } from "~/components/LevelView";
import { LanguageProvider } from "~/contexts/LanguageContext";
import { ALL_LEVELS, findLevel } from "~/content";
import { progressStore } from "~/lib/progress";

vi.mock("next/navigation", () => ({
    usePathname: () => "/levels/hello-world/",
    useSearchParams: () => new URLSearchParams(),
    useRouter: () => ({ push: () => {}, replace: () => {} }),
}));

// The page's engine is a Web Worker; the test runs the same harness in Node, in real Python.
vi.mock("~/lib/engine", () => ({
    run: createNodeRunner(),
    warmUpPython: () => () => {},
    usePythonLoading: () => false,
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

beforeEach(() => localStorage.clear());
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
        await waitFor(() => expect(screen.getAllByText("Hello, Python!").length).toBeGreaterThan(0));
    });

    it("checks a right answer against every test, solves the level and saves it", async () => {
        const solution = findLevel("hello-world")!.solution;
        renderLevel("hello-world", solution);
        fireEvent.click(await screen.findByRole("button", { name: "Check" }));
        expect(await screen.findByText("Level solved!")).toBeInTheDocument();
        expect(progressStore.read().levels["hello-world"]).toBeDefined();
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
        await waitFor(() => expect(screen.getAllByText(/failed|Hidden test/i).length).toBeGreaterThan(0));
        expect(screen.queryByText("Level solved!")).not.toBeInTheDocument();
        expect(progressStore.read().levels[level.id]).toBeUndefined();
    });
});
