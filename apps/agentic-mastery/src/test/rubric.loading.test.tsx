import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { es } from "./rubric/es";

vi.mock("next/navigation", () => ({ usePathname: () => "/", useRouter: () => ({ push: () => {} }) }));

const PATTERNS = "~/content/rubricPatterns/es";
const ID = "rewrite-bug-report";
const loaded = vi.fn();

beforeEach(() => {
    vi.resetModules();
    loaded.mockClear();
    vi.doMock(PATTERNS, original => {
        loaded();
        return original();
    });
    window.matchMedia ??= () => ({ matches: false, addEventListener() {}, removeEventListener() {} }) as never;
    localStorage.clear();
});
afterEach(() => {
    cleanup();
    vi.doUnmock(PATTERNS);
});

/** They are large, so they come with a rewrite exercise and not with every page. */
describe("the rubric patterns of the other languages", () => {
    it("stay away from the home page, the levels and the exam", async () => {
        await import("~/content");
        await import("~/components/home/Home");
        await import("~/components/level/LevelPage");
        await import("~/components/exam/ExamPage");
        expect(loaded).not.toHaveBeenCalled();
    });

    it("are there as soon as a rewrite exercise is, so an answer is graded at once", async () => {
        const { LanguageProvider } = await import("~/contexts/LanguageContext");
        const { LevelPage } = await import("~/components/level/LevelPage");
        const { progressStore } = await import("~/lib/progress");
        const { ALL_LEVELS } = await import("~/content");
        for (const { level } of ALL_LEVELS) if (level.id !== ID) progressStore.complete(level.id, 1);
        render(
            <LanguageProvider>
                <LevelPage id={ID} />
            </LanguageProvider>,
        );
        const field = await screen.findByRole("textbox");
        expect(loaded).toHaveBeenCalled();
        fireEvent.change(field, { target: { value: es[ID]!.good[0] } });
        fireEvent.click(screen.getByRole("button", { name: "Check" }));
        // The questions of the last step only follow a prompt that passed
        expect(screen.getAllByRole("checkbox").length).toBeGreaterThan(0);
    }, 20_000);
});
