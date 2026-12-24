import { registerCatalog } from "@mastery/i18n/text";
import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { createProgressStore } from "../src/store";
import { PlacementDialog } from "../src/ui/PlacementDialog";
import { demoApp, demoAppWithoutQuiz } from "./fixture";

function setup(language = "en", app = demoApp) {
    const store = createProgressStore(app);
    render(<PlacementDialog store={store} language={language} levelHref={id => `/levels/${id}/`} />);
    return store;
}

describe("PlacementDialog", () => {
    it("asks a new learner for their level and starts the course of the chosen tier", () => {
        const store = setup();
        expect(screen.getByRole("dialog", { name: "What is your level?" })).toBeInTheDocument();
        const pro = screen.getByRole("link", { name: /Pro/ });
        expect(pro).toHaveAttribute("href", "/levels/orch-1/");
        fireEvent.click(pro);
        expect(store.read().placement?.tier).toBe("pro");
        expect(store.read().openedCourses).toEqual(["flows", "orchestra"]);
        // Answered once: it does not come back.
        expect(screen.queryByRole("dialog")).toBeNull();
    });

    it("recommends a tier from the self-assessment when the app has no quiz", () => {
        const store = setup("en", demoAppWithoutQuiz);
        fireEvent.click(screen.getByRole("button", { name: "Not sure? Answer a few questions" }));
        fireEvent.click(screen.getByRole("button", { name: "Daily" }));
        fireEvent.click(screen.getByRole("button", { name: "Yes" }));
        expect(screen.getByText("Our suggestion: Pro.")).toBeInTheDocument();
        fireEvent.click(screen.getAllByRole("link", { name: /Pro/ })[0]!);
        expect(store.read().placement?.tier).toBe("pro");
    });

    it("keeps a tier apart from its hint, and a course title apart from its number of levels", () => {
        registerCatalog("fa", {
            ui: {
                "app:tier.beginner": "مبتدی",
                "app:placement.hint.beginner": "تازه شروع کرده‌ام",
                "app:placement.levels": "{count} مرحله",
            },
            text: {},
        });
        setup("fa");
        // Persian letters join across a missing space, whatever the margin between them.
        const beginner = screen.getAllByRole("link")[0]!;
        expect(beginner.textContent).toMatch(/^مبتدی تازه/);
        // The title is Latin and the count starts with a digit: only the title may run left to right.
        const title = within(beginner).getByText("Basics", { selector: "bdi" });
        expect(title.parentElement!.textContent).toBe("Basics · ۳ مرحله");
    });

    it("counts closing it as an answer, and never asks someone who already has progress", () => {
        const store = setup("de");
        fireEvent.click(screen.getByRole("button", { name: "Später entscheiden" }));
        expect(store.read().placement?.tier).toBeNull();
        expect(screen.queryByRole("dialog")).toBeNull();

        const returning = createProgressStore(demoApp);
        returning.complete("orch-1", 3);
        act(() => {
            render(<PlacementDialog store={returning} language="en" levelHref={id => id} />);
        });
        expect(screen.queryByRole("dialog")).toBeNull();
    });
});
