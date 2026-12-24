import { SHARED_LANGUAGE_EXPLICIT_KEY, SHARED_LANGUAGE_KEY } from "@mastery/i18n/createI18n";
import { cleanup, render, screen } from "@testing-library/react";
import type { ReactNode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { pythonApp } from "~/app.config";
import { AccountRoot } from "~/components/account/AccountRoot";
import { AchievementsPage } from "~/components/achievements/AchievementsPage";
import { LanguageProvider } from "~/contexts/LanguageContext";
import type { Language } from "~/lib/languages";
import { progressStore } from "~/lib/progress";

vi.mock("next/navigation", () => ({
    usePathname: () => "/",
    useRouter: () => ({ push: vi.fn(), replace: vi.fn() }),
    useSearchParams: () => new URLSearchParams(),
}));

function show(language: Language, page: ReactNode) {
    localStorage.setItem(SHARED_LANGUAGE_KEY, language);
    localStorage.setItem(SHARED_LANGUAGE_EXPLICIT_KEY, "1");
    render(
        <LanguageProvider>
            <AccountRoot>{page}</AccountRoot>
        </LanguageProvider>,
    );
}

/** The figures on a page after three levels with three stars each. */
async function figures(language: Language, page: ReactNode) {
    for (const { level } of pythonApp.levels.slice(0, 3)) progressStore.complete(level.id, 3);
    show(language, page);
    await screen.findByText(language === "fa" ? /^۳\/[۰-۹]+$/ : /^3\/\d+$/);
    return [...document.querySelectorAll("dl dd")].map(figure => figure.textContent!);
}

beforeEach(() => localStorage.clear());
afterEach(cleanup);

describe("the figures of the learner's progress", () => {
    const levels = pythonApp.levels.length;
    const persian = (value: number) => value.toLocaleString("fa");

    it("are written in the digits of the language on the achievements page", async () => {
        const [done, stars, xp, last] = await figures("fa", <AchievementsPage />);
        expect([done, stars, xp]).toEqual([
            `${persian(3)}/${persian(levels)}`,
            `${persian(9)}/${persian(levels * 3)}`,
            "۳۰",
        ]);
        expect(last).not.toMatch(/\d/);
        cleanup();
        expect((await figures("en", <AchievementsPage />)).slice(0, 3)).toEqual([
            `3/${levels}`,
            `9/${levels * 3}`,
            "30",
        ]);
    });

    it("include the exam result beside a certificate", async () => {
        const course = pythonApp.courses[0]!;
        for (const { level } of pythonApp.courseLevels(course)) progressStore.complete(level.id, 3);
        progressStore.recordExam(course.id, 93);
        for (const [language, percent] of [
            ["en", "93%"],
            ["fa", "۹۳%"],
        ] as const) {
            show(language, <AchievementsPage />);
            expect(await screen.findByText(percent)).toBeInTheDocument();
            cleanup();
        }
    });
});
