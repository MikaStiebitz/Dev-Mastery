import "@testing-library/jest-dom/vitest";
import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { ExamPage } from "~/components/exam/ExamPage";
import { Home } from "~/components/home/Home";
import { LevelView } from "~/components/LevelView";
import { courseLevels, findCourse } from "~/content";
import { findExam } from "~/content/exams";
import { LanguageProvider } from "~/contexts/LanguageContext";
import { EXAM_RESULTS_KEY } from "~/lib/exam/results";
import { attemptStorageKey } from "~/lib/exam/rules";
import { PROGRESS_KEY } from "~/lib/progress";
import { en } from "~/translations/en";

const nav = vi.hoisted(() => ({ pathname: "/exam/beginner/", search: "" }));
vi.mock("next/navigation", () => ({
    usePathname: () => nav.pathname,
    useSearchParams: () => new URLSearchParams(nav.search),
}));

const engine = vi.hoisted(() => ({
    open: vi.fn(async () => 11),
    close: vi.fn(async () => {}),
    exec: vi.fn(async () => ({ ok: true, results: [], changes: 0, ms: 0 })),
    version: "3.54.1",
    restarts: 0,
}));
vi.mock("~/lib/engine", () => ({
    getEngine: () => engine,
    announceEngineReady: () => {},
    useEngineVersion: () => null,
}));

const beginner = findCourse("beginner")!;
const exam = findExam("beginner")!;
const beginnerIds = courseLevels(beginner).map(entry => entry.level.id);

function storeLevels(ids: string[]) {
    const levels = Object.fromEntries(ids.map(id => [id, { stars: 3, at: "2026-01-01T00:00:00Z" }]));
    localStorage.setItem(PROGRESS_KEY, JSON.stringify({ version: 1, levels }));
}

const inLanguage = (node: React.ReactNode) => render(<LanguageProvider>{node}</LanguageProvider>);

const fill = (template: string, values: Record<string, string | number>) =>
    template.replace(/\{(\w+)\}/g, (_, key: string) => String(values[key]));

beforeEach(() => {
    localStorage.clear();
    window.scrollTo = vi.fn() as unknown as typeof window.scrollTo;
    vi.stubGlobal("matchMedia", (query: string) => ({
        matches: false,
        media: query,
        addEventListener: () => {},
        removeEventListener: () => {},
    }));
});

afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
});

describe("the exam page", () => {
    it("stays locked until every level of the course is done", async () => {
        storeLevels(beginnerIds.slice(0, 3));
        inLanguage(<ExamPage courseId="beginner" />);
        expect(
            await screen.findByText(fill(en["exam.locked"], { done: 3, total: beginnerIds.length })),
        ).toBeInTheDocument();
        expect(screen.queryByRole("button", { name: en["exam.start"] })).not.toBeInTheDocument();
    });

    it("starts a timed exam with one task per slot, and grades a hand-in", async () => {
        storeLevels(beginnerIds);
        inLanguage(<ExamPage courseId="beginner" />);
        fireEvent.click(await screen.findByRole("button", { name: en["exam.start"] }));

        const tasks = within_nav();
        expect(tasks).toHaveLength(4);
        expect(screen.getByRole("timer")).toHaveAccessibleName(`${en["exam.clock.label"]}: ${exam.minutes}:00`);
        const saved = JSON.parse(localStorage.getItem(attemptStorageKey("beginner"))!);
        expect(saved.taskIds).toHaveLength(4);
        // No hints and no query builder in the exam.
        expect(screen.queryByRole("button", { name: en["level.showHints"] })).not.toBeInTheDocument();

        fireEvent.click(screen.getByRole("button", { name: en["exam.submit"] }));
        fireEvent.click(await screen.findByRole("button", { name: en["exam.submitYes"] }));
        expect(await screen.findByRole("heading", { name: en["exam.result.failed"] })).toBeInTheDocument();
        expect(localStorage.getItem(attemptStorageKey("beginner"))).toBeNull();
        expect(JSON.parse(localStorage.getItem(EXAM_RESULTS_KEY)!).beginner).toMatchObject({
            passed: false,
            attempts: 1,
        });
    });

    it("grades an attempt whose time ran out while the page was closed", async () => {
        storeLevels(beginnerIds);
        const ids = exam.pool
            .filter(task => task.slot <= 4)
            .filter((_, i) => i % 2 === 0)
            .map(task => task.id);
        localStorage.setItem(
            attemptStorageKey("beginner"),
            JSON.stringify({
                version: 1,
                course: "beginner",
                taskIds: ids,
                startedAt: Date.now() - 60 * 60_000,
                limitMs: exam.minutes * 60_000,
                solved: ids.slice(0, 3),
                current: 3,
            }),
        );
        inLanguage(<ExamPage courseId="beginner" />);
        expect(await screen.findByRole("heading", { name: en["exam.result.passed"] })).toBeInTheDocument();
        expect(screen.getByText(en["exam.result.reason.timeout"])).toBeInTheDocument();
    });

    it("offers the certificate once the levels are done and the exam is passed", async () => {
        storeLevels(beginnerIds);
        localStorage.setItem(
            EXAM_RESULTS_KEY,
            JSON.stringify({ beginner: { passed: true, bestSolved: 4, total: 4, attempts: 1, lastTaskIds: [] } }),
        );
        inLanguage(<ExamPage courseId="beginner" />);
        expect(await screen.findByLabelText(en["cert.name"])).toBeInTheDocument();
        expect(screen.getByRole("button", { name: en["cert.download"] })).toBeDisabled();
        await act(async () => {
            fireEvent.change(screen.getByLabelText(en["cert.name"]), { target: { value: "Ada" } });
        });
        expect(screen.getByRole("button", { name: en["cert.download"] })).toBeEnabled();
        expect(screen.getByRole("link", { name: en["cert.linkedin"] })).toHaveAttribute(
            "href",
            expect.stringContaining("linkedin.com/profile/add"),
        );
    });
});

describe("the course map", () => {
    it("ends each course with its exam", async () => {
        nav.pathname = "/";
        nav.search = "course=beginner";
        storeLevels(beginnerIds);
        inLanguage(<Home />);
        const link = await screen.findByRole("link", { name: en["exam.row.start"] });
        expect(link.getAttribute("href")?.replace(/\/?$/, "/")).toBe("/exam/beginner/");
        nav.pathname = "/exam/beginner/";
        nav.search = "";
    });
});

describe("the way on after a course's last level", () => {
    it("leads to the exam while it is not passed", async () => {
        nav.pathname = "/";
        storeLevels(beginnerIds);
        inLanguage(<LevelView levelId={beginnerIds.at(-1)!} />);
        await act(async () => {});
        const onward = screen.getAllByRole("link", { name: en["exam.onward"] })[0]!;
        expect(onward.getAttribute("href")?.replace(/\/?$/, "/")).toBe("/exam/beginner/");
        nav.pathname = "/exam/beginner/";
    });
});

function within_nav() {
    const nav = screen.getByRole("navigation", { name: en["exam.hud.tasks"] });
    return Array.from(nav.querySelectorAll("button"));
}
