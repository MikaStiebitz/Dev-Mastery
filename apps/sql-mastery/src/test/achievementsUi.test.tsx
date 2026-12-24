import { cleanup, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { AchievementsPage } from "~/components/achievements/AchievementsPage";
import { AchievementStrip } from "~/components/achievements/AchievementStrip";
import { ALL_LEVELS } from "~/content";
import { LanguageProvider } from "~/contexts/LanguageContext";
import { ACHIEVEMENT_IDS } from "~/lib/achievements";
import { PROGRESS_KEY } from "~/lib/progress";
import { de } from "~/translations/de";
import { en } from "~/translations/en";

vi.mock("next/navigation", () => ({
    usePathname: () => "/achievements/",
    useSearchParams: () => new URLSearchParams(),
}));

const ids = ALL_LEVELS.map(entry => entry.level.id);

function save(stars: Record<string, number>) {
    localStorage.setItem(
        PROGRESS_KEY,
        JSON.stringify({
            version: 1,
            levels: Object.fromEntries(
                Object.entries(stars).map(([id, s]) => [id, { stars: s, at: "2026-12-07T00:00:00.000Z" }]),
            ),
        }),
    );
}

function renderIn(language: "en" | "de" | "fa", node: React.ReactNode) {
    localStorage.setItem("sql-mastery-language", language);
    localStorage.setItem("sql-mastery-language-explicit", "1");
    return render(<LanguageProvider>{node}</LanguageProvider>);
}

beforeEach(() => localStorage.clear());
afterEach(cleanup);

describe("the translations", () => {
    it("name and describe every achievement in both languages", () => {
        for (const id of ACHIEVEMENT_IDS) {
            for (const dictionary of [en, de] as Record<string, string>[]) {
                expect(dictionary[`achievement.${id}.name`], id).toBeTruthy();
                expect(dictionary[`achievement.${id}.desc`], id).toBeTruthy();
            }
        }
    });
});

describe("the achievements page", () => {
    it("starts with everything locked and says so", async () => {
        renderIn("en", <AchievementsPage />);
        expect(await screen.findByText(`0 of ${ACHIEVEMENT_IDS.length} unlocked`)).toBeInTheDocument();
        expect(screen.getByText(en["achievements.empty"])).toBeInTheDocument();
        expect(screen.getByTestId("achievement-first-query")).toHaveAttribute("data-unlocked", "false");
    });

    it("counts in the digits of the language", async () => {
        save({ [ids[0]!]: 3, [ids[1]!]: 1 });
        renderIn("fa", <AchievementsPage />);
        expect(
            await within(await screen.findByTestId("achievement-getting-going")).findByText(/^۲ از [۰-۹]+$/),
        ).toBeVisible();
    });

    it("unlocks from the saved levels, with a bar for the ones still to go", async () => {
        save({ [ids[0]!]: 3, [ids[1]!]: 1 });
        renderIn("de", <AchievementsPage />);

        const first = await screen.findByTestId("achievement-first-query");
        expect(first).toHaveAttribute("data-unlocked", "true");
        expect(within(first).getByText("Erste Abfrage")).toBeInTheDocument();
        expect(screen.getByTestId("achievement-flawless")).toHaveAttribute("data-unlocked", "true");

        const going = screen.getByTestId("achievement-getting-going");
        expect(going).toHaveAttribute("data-unlocked", "false");
        expect(within(going).getByRole("progressbar")).toHaveAttribute("aria-valuenow", "2");
        expect(screen.getByTestId("achievements-count")).toHaveTextContent("2 von 20 freigeschaltet");
    });

    it("links to the leaderboard only in a build with accounts", async () => {
        renderIn("en", <AchievementsPage />);
        await screen.findByTestId("achievements-count");
        expect(screen.queryByRole("link", { name: en["achievements.toLeaderboard"] })).toBeNull();
    });
});

describe("the achievement strip", () => {
    it("shows icons for known ids, skips unknown ones and folds the rest into +n", () => {
        renderIn("en", <AchievementStrip ids={["first-query", "from-the-future", "flawless", "joiner"]} max={2} />);
        expect(screen.getByTitle("First query")).toBeInTheDocument();
        expect(screen.getByTitle("Flawless")).toBeInTheDocument();
        expect(screen.queryByTitle("Joiner")).toBeNull();
        expect(screen.getByText("+1")).toBeInTheDocument();
    });

    it("renders nothing when nothing is unlocked", () => {
        const { container } = renderIn("en", <AchievementStrip ids={[]} />);
        expect(container).toBeEmptyDOMElement();
    });
});
