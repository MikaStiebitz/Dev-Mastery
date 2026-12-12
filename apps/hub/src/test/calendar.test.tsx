import { render } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import { ActivityCalendar, CALENDAR_WEEKS, calendarDays } from "~/components/progress/ActivityCalendar";
import { LanguageProvider } from "~/contexts/LanguageContext";
import { dayKey } from "~/lib/overview";

afterEach(() => localStorage.clear());

function squares(container: HTMLElement): HTMLElement[] {
    return [...container.querySelectorAll<HTMLElement>('[role="img"] > span')];
}

/** Today's square carries an outline. (By class list: jsdom's selector engine trips over "rounded-[3px]".) */
const isToday = (square: HTMLElement) => square.classList.contains("outline-2");

describe("the activity calendar", () => {
    const now = new Date(2027, 0, 20, 10).getTime(); // a Wednesday

    it("ends with the week of today, Monday on top", () => {
        const days = calendarDays({ [dayKey(now)]: 2 }, now, CALENDAR_WEEKS);
        expect(days).toHaveLength(CALENDAR_WEEKS * 7);
        const today = days.find(day => day.today);
        expect(today).toMatchObject({ key: "2027-01-20", count: 2, future: false });
        // Wednesday is the third row of the last column; Thursday to Sunday are still to come.
        expect(days.indexOf(today!)).toBe((CALENDAR_WEEKS - 1) * 7 + 2);
        expect(days.slice(-4).every(day => day.future)).toBe(true);
    });

    // The static HTML is rendered at build time. Squares dated from that clock kept the build day
    // marked as "today" (and its tooltips) for every visitor until the next deploy.
    it("has no dates before the device's clock is known", () => {
        localStorage.setItem("dev-mastery-language", "en");
        localStorage.setItem("dev-mastery-language-explicit", "1");
        const { container, rerender } = render(
            <LanguageProvider>
                <ActivityCalendar activity={{}} now={0} />
            </LanguageProvider>,
        );
        expect(squares(container)).toHaveLength(CALENDAR_WEEKS * 7);
        expect(squares(container).some(square => square.title !== "")).toBe(false);
        expect(squares(container).some(isToday)).toBe(false);

        rerender(
            <LanguageProvider>
                <ActivityCalendar activity={{ "2027-01-19": 1 }} now={now} />
            </LanguageProvider>,
        );
        const today = squares(container).find(isToday);
        expect(today?.title).toMatch(/Jan 20/);
        expect(squares(container).filter(square => /: 1 level$/.test(square.title))).toHaveLength(1);
        expect(container.querySelector('[role="img"]')?.getAttribute("aria-label")).toMatch(/1 active day$/);
    });
});
