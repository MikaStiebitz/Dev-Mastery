import { cleanup, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { LanguageProvider } from "~/contexts/LanguageContext";
import { getAvailableStagesForDifficulty } from "~/config/difficulties";
import { getStageLevelIds } from "~/lib/courseProgress";
import { LEVELS_ADDED_2026_12_03 } from "~/lib/exam/status";
import { CertificatesSection, firstOpenLevelHref } from "~/components/CertificatesSection";
import en from "~/translations/en/exam";

/**
 * The certificates section on the home page is the one place for course progress and certificates
 * (discussion #151: certificates were gone after the courses grew on 2026-12-03).
 */

const state = vi.hoisted(() => ({ completedLevels: {} as Record<string, number[]> }));
const progressManager = {
    getProgress: () => ({ completedLevels: state.completedLevels, levelStars: {} }),
    getExamRecord: () => null,
};
vi.mock("~/contexts/GameContext", () => ({
    useGameContext: () => ({ progressManager }),
}));

/** Every level the course had before 2026-12-03. */
const legacy = (course: "beginner" | "advanced" | "pro") =>
    Object.fromEntries(
        getAvailableStagesForDifficulty(course).map(stage => [
            stage,
            getStageLevelIds(stage).filter(id => !(LEVELS_ADDED_2026_12_03[stage] ?? []).includes(id)),
        ]),
    );

const renderSection = () =>
    render(
        <LanguageProvider>
            <CertificatesSection />
        </LanguageProvider>,
    );

beforeEach(() => {
    localStorage.clear();
    state.completedLevels = {};
});
afterEach(cleanup);

describe("the certificates section", () => {
    it("stays hidden for a new player", () => {
        renderSection();
        expect(screen.queryByRole("heading", { name: en["exam.certificates.title"] })).toBeNull();
    });

    it("shows every course with its progress as soon as a level is played", () => {
        state.completedLevels = { Intro: [1, 2] };
        renderSection();
        expect(screen.getByRole("heading", { name: en["exam.certificates.title"] })).toBeInTheDocument();
        expect(screen.getAllByRole("progressbar")).toHaveLength(3);
        const continueLinks = screen.getAllByRole("link", { name: en["exam.certificates.continue"] });
        expect(continueLinks[0]).toHaveAttribute("href", "/intro?stage=Intro&level=3");
    });

    it("gives back a certificate from before the new levels, with the way to them", () => {
        state.completedLevels = legacy("beginner");
        renderSection();
        expect(screen.getByRole("button", { name: /Download PNG/ })).toBeInTheDocument();
        const note = screen.getByText(/New levels since you earned it: 3\./);
        expect(within(note).getByRole("link", { name: en["exam.certificates.continue"] })).toHaveAttribute(
            "href",
            "/intro?stage=Intro&level=5",
        );
    });
});

describe("firstOpenLevelHref", () => {
    it("is null once a course is done", () => {
        const all = Object.fromEntries(
            getAvailableStagesForDifficulty("pro").map(stage => [stage, getStageLevelIds(stage)]),
        );
        expect(firstOpenLevelHref("pro", all)).toBeNull();
        expect(firstOpenLevelHref("pro", {})).toBe("/rebase?stage=Rebase&level=1");
    });
});
