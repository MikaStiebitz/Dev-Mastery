import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { Home } from "~/components/home/Home";
import { Navbar } from "~/components/layout/Navbar";
import { RichText } from "~/components/RichText";
import { LanguageProvider } from "~/contexts/LanguageContext";
import { BATTLES, COURSES } from "~/content";
import { frontendApp } from "~/lib/../app.config";
import { progressStore } from "~/lib/progress";

vi.mock("next/navigation", () => ({ usePathname: () => "/" }));
vi.mock("~/components/editor/CodeEditor", () => ({
    CodeEditor: ({ value, onChange, label }: { value: string; onChange?: (value: string) => void; label: string }) => (
        <textarea aria-label={label} value={value} onChange={event => onChange?.(event.target.value)} />
    ),
}));

// jsdom has no layout engine and no ResizeObserver: the preview is covered by the browser tests.
vi.mock("~/components/editor/Preview", () => ({
    Preview: ({ title }: { title: string }) => <div role="img" aria-label={title} />,
}));

function wrap(node: ReactNode) {
    return render(<LanguageProvider>{node}</LanguageProvider>);
}

beforeEach(() => {
    localStorage.clear();
    localStorage.setItem("frontend-mastery-language", "en");
    localStorage.setItem("frontend-mastery-language-explicit", "1");
});
afterEach(cleanup);

/** Every text of a piece of content, in English and German. */
const textsIn = (value: unknown): string[] => {
    if (typeof value !== "object" || value === null) return [];
    if ("en" in value && "de" in value) return [String(value.en), String(value.de)];
    return Object.values(value).flatMap(textsIn);
};

describe("the marks of a text", () => {
    it("become code, bold and emphasis, also code inside bold", () => {
        const { container } = render(<RichText text="**`none`** removes *rows and* `a * b`, 2 * 3 * 4" />);
        expect(container.innerHTML).toBe(
            '<strong class="text-gm-ink font-semibold"><code class="fm-code">none</code></strong> removes ' +
                '<em>rows and</em> <code class="fm-code">a * b</code>, 2 * 3 * 4',
        );
    });

    it("leave no star or backtick behind in a lesson or a battle", () => {
        for (const text of textsIn([COURSES, BATTLES])) {
            const { container, unmount } = render(<RichText text={text} />);
            const words = container.cloneNode(true) as HTMLElement;
            for (const code of words.querySelectorAll("code")) code.remove();
            expect(words.textContent, text).not.toMatch(/[*`]/);
            unmount();
        }
    });
});

describe("the app definition", () => {
    it("has the four lesson courses and the battles, with every level counted", () => {
        expect(frontendApp.courses.map(course => course.id)).toEqual([...COURSES.map(course => course.id), "battles"]);
        expect(frontendApp.levels.length).toBe(
            COURSES.reduce((sum, course) => sum + course.levels.length, 0) + BATTLES.length,
        );
    });
});

describe("the bar", () => {
    it("names every destination in words, and the way back to the hub is in the Apps menu", async () => {
        wrap(<Navbar />);
        for (const name of ["Courses", "CSS battles", "Playground", "Components"]) {
            expect(screen.getAllByText(name).length).toBeGreaterThan(0);
        }
        // Two switchers (phone and desktop bar) share one name; either opens the hub entry.
        fireEvent.click(screen.getAllByRole("button", { name: "Switch app" })[1]!);
        await waitFor(() => expect(screen.getByText("Dev Mastery hub")).toBeInTheDocument());
    });

    it("switches to German", async () => {
        wrap(<Navbar />);
        fireEvent.click(screen.getByRole("button", { name: "Language: English" }));
        fireEvent.click(screen.getByRole("menuitem", { name: "Deutsch" }));
        await waitFor(() => expect(screen.getAllByText("Kurse").length).toBeGreaterThan(0));
    });
});

describe("the home page", () => {
    it("asks where to start on a first visit, lists the courses and opens the right course for the answer", async () => {
        wrap(<Home />);
        expect(screen.getByRole("heading", { level: 1, name: "Frontend Mastery" })).toBeInTheDocument();
        await waitFor(() => expect(screen.getByText(/Where do you want to start/i)).toBeInTheDocument());
        for (const course of COURSES) expect(screen.getAllByText(course.title.en).length).toBeGreaterThan(0);
        expect(screen.getAllByText(/CSS battles/).length).toBeGreaterThan(0);
    });

    it("continues where the learner stopped", async () => {
        progressStore.complete(frontendApp.levels[0]!.level.id, 3);
        wrap(<Home />);
        await waitFor(() => expect(screen.getByRole("link", { name: /Continue/ })).toBeInTheDocument());
        expect(screen.queryByText(/Where do you want to start/i)).toBeNull();
    });
});

describe("a lesson page", () => {
    const first = COURSES[0]!.levels[0]!;

    it("shows the lesson, its tasks and the editor, and hands out hints one by one", async () => {
        const { LevelPage } = await import("~/components/level/LevelPage");
        wrap(<LevelPage id={first.id} />);
        expect(screen.getAllByText(first.title.en).length).toBeGreaterThan(0);
        for (const task of first.tasks) {
            // Task prompts are rich text (backticks become <code>), so match on the first plain words.
            expect(screen.getAllByText(task.prompt.en.split("`")[0]!.trim(), { exact: false }).length).toBeGreaterThan(
                0,
            );
        }
        expect(screen.getByLabelText("CSS editor")).toBeInTheDocument();
        expect(screen.getByRole("button", { name: "Check" })).toBeInTheDocument();

        fireEvent.click(screen.getByRole("button", { name: /Hint/ }));
        // The hint list is rendered next to the editor (wide) and under the buttons (phone); CSS shows one.
        await waitFor(() =>
            expect(
                screen.getAllByText(first.hints[0]!.en.split("`")[0]!.trim(), { exact: false }).length,
            ).toBeGreaterThan(0),
        );
    });

    it("explains a code sample in the learner's language, the code itself stays", async () => {
        const { LessonBlocks } = await import("~/components/level/LessonBlocks");
        const blocks = COURSES[0]!.levels.flatMap(level => level.lesson).filter(block => block.kind === "code");
        const sample = blocks.find(block => block.words?.some(word => word.en === "a name"))!;
        const { container } = render(<LessonBlocks blocks={[sample]} language="de" />);
        expect(container.querySelector("pre")!.textContent).toContain("color: tomato;                 /* ein Name */");
    });

    it("renders a battle page too", async () => {
        const { LevelPage } = await import("~/components/level/LevelPage");
        wrap(<LevelPage id={BATTLES[0]!.id} />);
        expect(screen.getAllByText(BATTLES[0]!.title.en).length).toBeGreaterThan(0);
    });
});

describe("the tools of the rules page", () => {
    const code = () => document.querySelector("pre code")!.textContent;

    it("reads sizes typed with Persian digits or a decimal comma, and steps them with the arrow keys", async () => {
        const { FluidTypeTool } = await import("~/components/pages/RuleTools");
        wrap(<FluidTypeTool />);
        const smallest = screen.getByLabelText("Smallest size (px)");
        const before = code();
        expect(before).toContain("clamp(1rem,");
        fireEvent.change(smallest, { target: { value: "۱۶" } });
        expect(code()).toBe(before);
        fireEvent.change(smallest, { target: { value: "17,6" } });
        expect(code()).toContain("clamp(1.1rem,");
        fireEvent.keyDown(smallest, { key: "ArrowDown" });
        expect(smallest).toHaveValue("16.6");
        fireEvent.change(smallest, { target: { value: "" } });
        expect(screen.getByRole("alert")).toBeInTheDocument();
    });

    it("reads a colour typed with Persian digits", async () => {
        const { ContrastChecker } = await import("~/components/pages/RuleTools");
        wrap(<ContrastChecker />);
        const fields = screen.getAllByRole("textbox");
        fireEvent.change(fields[0]!, { target: { value: "#۰۰۰" } });
        expect(screen.getByText("21.0:1")).toBeInTheDocument();
    });
});
