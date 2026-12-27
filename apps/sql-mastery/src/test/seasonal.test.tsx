import "@testing-library/jest-dom/vitest";
import { act, cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { readFileSync } from "node:fs";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { ShopEffects } from "~/components/shop/ShopEffects";
import { ShopPage } from "~/components/shop/ShopPage";
import { Home } from "~/components/home/Home";
import { SeasonBanner } from "~/components/seasonal/SeasonBanner";
import { LIMITED_SWATCHES } from "~/components/seasonal/seasonMeta";
import { ALL_LEVELS } from "~/content";
import { LanguageProvider } from "~/contexts/LanguageContext";
import { completeLevel, type Progress } from "~/lib/progress";
import {
    activeEventAt,
    formatEventDate,
    inEventAt,
    nextWindow,
    SEASONAL_EVENTS,
    seasonalOffer,
    timeLeftParts,
    windowAt,
    windowInYear,
} from "~/lib/seasonalEvents";
import { LIMITED_ITEMS } from "~/lib/seasonalShop";
import { maxArcadeCoins } from "~/lib/arcade/games";
import {
    coinBalance,
    coinsEarned,
    EMPTY_SHOP,
    findItem,
    maxEarnableCoins,
    parseShop,
    purchase,
    SHOP_BOOT_SCRIPT,
    SHOP_ITEMS,
    SHOP_KEY,
    THEME_IDS,
} from "~/lib/shop";
import { de } from "~/translations/de";
import { en } from "~/translations/en";

vi.mock("next/navigation", () => ({
    usePathname: () => "/shop/",
    useSearchParams: () => new URLSearchParams(),
    useRouter: () => ({ push: vi.fn(), replace: vi.fn() }),
}));

const DAY = 24 * 60 * 60 * 1000;
const utc = (y: number, m: number, d: number, h = 0, min = 0, s = 0) => Date.UTC(y, m - 1, d, h, min, s);
const ids = ALL_LEVELS.map(entry => entry.level.id);

const progressAt = (at: string, stars: 1 | 2 | 3 = 3, count = 1): Progress => ({
    version: 1,
    levels: Object.fromEntries(ids.slice(0, count).map(id => [id, { stars, at }])),
});

beforeEach(() => {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date("2026-03-10T12:00:00Z"));
    localStorage.clear();
    document.documentElement.removeAttribute("data-sql-theme");
});
afterEach(() => {
    cleanup();
    vi.useRealTimers();
    vi.unstubAllGlobals();
});

describe("the calendar", () => {
    it("runs whole UTC days: the first instant is in, the last day is in, the next midnight is out", () => {
        expect(activeEventAt(utc(2026, 11, 30, 23, 59, 59))).toBeNull();
        expect(activeEventAt(utc(2026, 12, 1))?.event.id).toBe("year-end-close");
        expect(activeEventAt(utc(2026, 12, 31, 23, 59, 59))?.event.id).toBe("year-end-close");
        expect(activeEventAt(utc(2027, 1, 1))).toBeNull();
        expect(activeEventAt(utc(2026, 6, 7, 23, 59, 59))?.event.id).toBe("codd-week");
        expect(activeEventAt(utc(2026, 6, 8))).toBeNull();
        expect(activeEventAt(utc(2026, 9, 15))?.event.id).toBe("back-to-schema");
    });

    it("never has two events at once, in any hour of two years", () => {
        for (let ms = utc(2026, 1, 1); ms < utc(2028, 1, 1); ms += 6 * 60 * 60 * 1000) {
            const running = SEASONAL_EVENTS.filter(event => windowAt(event, ms));
            expect(running.length).toBeLessThanOrEqual(1);
        }
    });

    it("gives every event its own limited theme, with a swatch, a stylesheet block and both texts", () => {
        const css = readFileSync(path.join(process.cwd(), "src/styles/seasonal.css"), "utf8");
        expect(new Set(SEASONAL_EVENTS.map(event => event.themeId)).size).toBe(SEASONAL_EVENTS.length);
        for (const event of SEASONAL_EVENTS) {
            expect(css).toContain(`html[data-sql-theme="${event.themeId}"]`);
            expect(LIMITED_SWATCHES[event.themeId]).toHaveLength(3);
            for (const dictionary of [en, de]) {
                expect(dictionary[`season.${event.id}.name`]).toBeTruthy();
                expect(dictionary[`shop.item.${event.themeId}.name`]).toBeTruthy();
            }
        }
    });

    it("says what is left in one unit, rounded up", () => {
        expect(timeLeftParts(29 * DAY - 1)).toEqual({ value: 29, unit: "day" });
        expect(timeLeftParts(5 * 60 * 60 * 1000)).toEqual({ value: 5, unit: "hour" });
        expect(timeLeftParts(90_000)).toEqual({ value: 2, unit: "minute" });
        expect(nextWindow(SEASONAL_EVENTS[2]!, utc(2026, 12, 31, 12)).end).toBe(
            windowInYear(SEASONAL_EVENTS[2]!, 2026).end,
        );
        expect(seasonalOffer(SEASONAL_EVENTS[2]!, false, utc(2026, 3, 1))).toBe("teaser");
        expect(seasonalOffer(SEASONAL_EVENTS[2]!, false, utc(2026, 12, 3))).toBe("on-sale");
        expect(seasonalOffer(SEASONAL_EVENTS[2]!, true, utc(2026, 3, 1))).toBe("owned");
    });

    it("names its days in Gregorian months in Persian too, unlike a learner's own dates", () => {
        expect(formatEventDate(utc(2026, 12, 31), "en")).toBe("December 31");
        expect(formatEventDate(utc(2026, 12, 31), "fa")).toBe("۳۱ دسامبر");
    });
});

describe("coins", () => {
    it("pays double for a level first finished during an event, three-star bonus included", () => {
        expect(coinsEarned(progressAt("2026-12-04T10:00:00.000Z", 1))).toBe(20);
        expect(coinsEarned(progressAt("2026-12-04T10:00:00.000Z", 3))).toBe(30);
        expect(coinsEarned(progressAt("2026-12-04T10:00:00.000Z", 3, 4))).toBe(120);
    });

    it("pays the standard rate outside an event, and for a time it cannot read", () => {
        expect(coinsEarned(progressAt("2026-03-04T10:00:00.000Z", 3))).toBe(15);
        expect(coinsEarned(progressAt("2026-12-31T23:59:59.999Z", 1))).toBe(20);
        expect(coinsEarned(progressAt("2027-01-01T00:00:00.000Z", 1))).toBe(10);
        expect(coinsEarned(progressAt("not a time", 1))).toBe(10);
        expect(inEventAt("2026-09-30T23:59:59Z")).toBe(true);
        expect(inEventAt("2026-10-01T00:00:00Z")).toBe(false);
    });

    it("pays the clear of a level at the clock of the moment, so finishing in December doubles", () => {
        vi.setSystemTime(new Date("2026-12-10T09:00:00Z"));
        completeLevel(ids[0]!, 3);
        const progress = JSON.parse(localStorage.getItem("sql-mastery-progress")!) as Progress;
        expect(coinsEarned(progress)).toBe(30);
    });

    it("leaves XP alone and the standard ceiling where it was", () => {
        expect(maxEarnableCoins()).toBe(ALL_LEVELS.length * 15 + maxArcadeCoins());
        // The regular stock is still the thing to save for; the limited themes are extras on top.
        expect(SHOP_ITEMS.reduce((sum, item) => sum + item.price, 0)).toBeGreaterThan(maxEarnableCoins());
    });
});

describe("buying a limited theme", () => {
    const theme = LIMITED_ITEMS[2]!; // ledger, December

    it("is possible while its event runs, and only then", () => {
        const december = utc(2026, 12, 5);
        const bought = purchase(EMPTY_SHOP, 999, theme.id, december);
        expect(bought).toMatchObject({ ok: true, state: { owned: ["ledger"], theme: "ledger" } });
        expect(purchase(EMPTY_SHOP, 999, theme.id, utc(2026, 3, 5))).toEqual({ ok: false, reason: "closed" });
        expect(purchase(EMPTY_SHOP, 5, theme.id, december)).toEqual({ ok: false, reason: "poor" });
    });

    it("stays owned and usable all year, and a theme that is not owned is dropped", () => {
        const kept = parseShop(JSON.stringify({ version: 1, owned: ["ledger"], theme: "ledger" }));
        expect(kept).toMatchObject({ owned: ["ledger"], theme: "ledger" });
        expect(parseShop(JSON.stringify({ version: 1, owned: [], theme: "ledger" })).theme).toBeNull();
        expect(findItem("blueprint")?.price).toBe(theme.price);
    });

    it("is known to the boot script, so a bought theme does not flash", () => {
        for (const event of SEASONAL_EVENTS) expect(THEME_IDS).toContain(event.themeId);
        const raw = JSON.stringify({ version: 1, owned: ["relation"], theme: "relation", zebra: false, wide: false });
        localStorage.setItem(SHOP_KEY, raw);
        new Function(SHOP_BOOT_SCRIPT)();
        expect(document.documentElement).toHaveAttribute("data-sql-theme", "relation");
    });

    it("keeps its price out of the balance until bought, and charges it after", () => {
        const progress = progressAt("2026-12-04T10:00:00.000Z", 3, 6);
        expect(coinBalance(progress, EMPTY_SHOP)).toBe(180);
        const bought = purchase(EMPTY_SHOP, 180, "ledger", utc(2026, 12, 5));
        expect(bought.ok && coinBalance(progress, bought.state)).toBe(180 - theme.price);
    });
});

describe("the home page banner", () => {
    const renderBanner = () =>
        render(
            <LanguageProvider>
                <SeasonBanner />
            </LanguageProvider>,
        );

    it("announces the running event with its pitch, the double coins and the way to the shop", async () => {
        vi.setSystemTime(new Date("2026-12-07T10:00:00Z"));
        renderBanner();
        const region = await screen.findByRole("region", { name: "Year-End Close" });
        expect(within(region).getByText(/Every coin you earn pays double until December 31/)).toBeInTheDocument();
        expect(within(region).getByText("Double coins")).toBeInTheDocument();
        expect(within(region).getByRole("link", { name: /Ledger in the shop/ })).toHaveAttribute(
            "href",
            expect.stringMatching(/^\/shop\/?$/),
        );
        expect(
            within(region).getByRole("img", { name: /runs from December 1 to December 31\. 25 days left/ }),
        ).toBeInTheDocument();
    });

    it("says how old Codd's paper is in Codd Week", async () => {
        vi.setSystemTime(new Date("2026-06-03T10:00:00Z"));
        renderBanner();
        expect(await screen.findByText(/56 years ago this June/)).toBeInTheDocument();
    });

    it("shows nothing outside an event", () => {
        const { container } = renderBanner();
        expect(container).toBeEmptyDOMElement();
    });

    it("is on the home page", async () => {
        vi.setSystemTime(new Date("2026-12-07T10:00:00Z"));
        vi.stubGlobal("matchMedia", () => ({ matches: true, addEventListener() {}, removeEventListener() {} }));
        render(
            <LanguageProvider>
                <Home />
            </LanguageProvider>,
        );
        expect(await screen.findByRole("region", { name: "Year-End Close" })).toBeInTheDocument();
    });
});

describe("the shop's seasonal shelf", () => {
    const renderShop = async () => {
        render(
            <LanguageProvider>
                <ShopEffects />
                <ShopPage />
            </LanguageProvider>,
        );
        await act(async () => undefined);
    };

    it("sells the running event's theme and teases the other two with the day they return", async () => {
        vi.setSystemTime(new Date("2026-12-07T10:00:00Z"));
        await renderShop();
        const ledger = within(screen.getByTestId("season-item-ledger"));
        expect(ledger.getByText("Limited")).toBeInTheDocument();
        expect(ledger.getByText(/On sale until December 31/)).toBeInTheDocument();
        expect(ledger.getByRole("button", { name: /missing/ })).toBeDisabled();
        for (const [id, date] of [
            ["relation", "June 1"],
            ["blueprint", "September 1"],
        ] as const) {
            const item = within(screen.getByTestId(`season-item-${id}`));
            expect(item.getByText(new RegExp(`Back on ${date}`))).toBeInTheDocument();
            expect(item.getByText("This theme is not on sale right now.")).toBeInTheDocument();
            expect(item.queryByRole("button")).toBeNull();
        }
        expect(screen.getByTestId("shop-balance")).toHaveTextContent("2×");
    });

    it("buys it with doubled coins, puts it on, and keeps it listed after the event", async () => {
        vi.setSystemTime(new Date("2026-12-07T10:00:00Z"));
        // Six three-star levels in December: 6 × 30 = 180 coins.
        for (const id of ids.slice(0, 6)) completeLevel(id, 3);
        await renderShop();
        expect(screen.getByTestId("shop-balance")).toHaveTextContent("180");

        fireEvent.click(within(screen.getByTestId("season-item-ledger")).getByRole("button", { name: /Buy for 120/ }));
        expect(document.documentElement).toHaveAttribute("data-sql-theme", "ledger");
        expect(screen.getByTestId("shop-balance")).toHaveTextContent("60");
        expect(JSON.parse(localStorage.getItem(SHOP_KEY)!)).toMatchObject({ owned: ["ledger"], theme: "ledger" });

        cleanup();
        document.documentElement.removeAttribute("data-sql-theme");
        vi.setSystemTime(new Date("2027-02-01T10:00:00Z"));
        await renderShop();
        const owned = within(screen.getByTestId("season-item-ledger"));
        expect(owned.getByRole("button", { name: "In use" })).toBeInTheDocument();
        fireEvent.click(owned.getByRole("button", { name: "In use" }));
        expect(document.documentElement).not.toHaveAttribute("data-sql-theme");
        expect(owned.getByRole("button", { name: "Use" })).toBeInTheDocument();
        expect(screen.getByTestId("shop-balance")).not.toHaveTextContent("2×");
    });
});
