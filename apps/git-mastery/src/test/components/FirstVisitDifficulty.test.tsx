import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

/** Where the first-visit difficulty question is asked, and where it stays out of the way. */

let pathname = "/";
vi.mock("next/navigation", () => ({ usePathname: () => pathname }));
vi.mock("~/components/DifficultySelector", () => ({
    DifficultySelector: ({ isOpen }: { isOpen: boolean }) => (isOpen ? <div role="dialog" /> : null),
}));

const { FirstVisitDifficulty } = await import("~/components/FirstVisitDifficulty");

describe("the first-visit difficulty question", () => {
    beforeEach(() => localStorage.clear());
    afterEach(cleanup);

    it("is asked on the page a new learner lands on", () => {
        pathname = "/faq/";
        render(<FirstVisitDifficulty />);
        expect(screen.getByRole("dialog")).toBeInTheDocument();
    });

    it("waits while the learner is on the emergency finder, then asks on the next page", () => {
        pathname = "/rescue/";
        const { rerender } = render(<FirstVisitDifficulty />);
        expect(screen.queryByRole("dialog")).toBeNull();

        pathname = "/";
        rerender(<FirstVisitDifficulty />);
        expect(screen.getByRole("dialog")).toBeInTheDocument();
    });
});
