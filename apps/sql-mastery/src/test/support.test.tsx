import "@testing-library/jest-dom/vitest";
import { AccountServicesProvider } from "@mastery/account/services";
import { resetShopOpenForTests } from "@mastery/account/shopOpen";
import * as code from "@mastery/supporter/code";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { ShopPage } from "~/components/shop/ShopPage";
import { BaristaTile } from "~/components/support/BaristaTile";
import { SupportCard } from "~/components/support/SupportCard";
import { SupportButton } from "~/components/support/SupportButton";
import { SupportRoot } from "~/components/support/SupportRoot";
import { ALL_LEVELS } from "~/content";
import { LanguageProvider } from "~/contexts/LanguageContext";
import { PROGRESS_KEY } from "~/lib/progress";
import { coffeeLines } from "~/lib/support/coffee";
import {
    applyBarista,
    BARISTA_BOOT_SCRIPT,
    BARISTA_KEY,
    NUDGE_KEY,
    readSupporter,
    redeemSupporterCode,
    setBarista,
    SUPPORTER_KEY,
} from "~/lib/support/store";
import { de } from "~/translations/de";
import { en } from "~/translations/en";

vi.mock("next/navigation", () => ({ usePathname: () => "/", useSearchParams: () => new URLSearchParams() }));

const DAY = 24 * 60 * 60 * 1000;

function saveProgress(levels: number) {
    const entries = ALL_LEVELS.slice(0, levels).map(entry => [
        entry.level.id,
        { stars: 3, at: "2026-12-04T00:00:00.000Z" },
    ]);
    localStorage.setItem(PROGRESS_KEY, JSON.stringify({ version: 1, levels: Object.fromEntries(entries) }));
}

/** A nudge record whose first sight was long ago and that is not snoozed. */
function saveDueNudge() {
    localStorage.setItem(
        NUDGE_KEY,
        JSON.stringify({ firstSeen: new Date(Date.now() - DAY).toISOString(), shown: 0, snoozeUntil: null }),
    );
}

function verifies(ok: boolean) {
    vi.spyOn(code, "verifySupporterCode").mockResolvedValue(
        ok ? { ok: true, payload: { v: 1, n: "Ada" } } : { ok: false, reason: "invalid" },
    );
}

const t = (key: keyof typeof en) => en[key];

beforeEach(() => {
    localStorage.clear();
    document.documentElement.removeAttribute("data-sql-barista");
    window.history.replaceState(null, "", "/");
});
afterEach(() => {
    cleanup();
    vi.useRealTimers();
    vi.restoreAllMocks();
});

describe("the supporter record", () => {
    it("lives under SQL Mastery's own key, not Git Mastery's", async () => {
        verifies(true);
        expect(await redeemSupporterCode("GM1.x.y")).toMatchObject({ ok: true });
        expect(localStorage.getItem(SUPPORTER_KEY)).not.toBeNull();
        expect(SUPPORTER_KEY).toBe("sql-mastery-supporter");
        expect(localStorage.getItem("gitmastery-supporter")).toBeNull();
        expect(readSupporter()?.name).toBe("Ada");
    });

    it("stores nothing for a code that does not verify", async () => {
        verifies(false);
        expect(await redeemSupporterCode("nope")).toEqual({ ok: false, reason: "invalid" });
        expect(localStorage.getItem(SUPPORTER_KEY)).toBeNull();
    });
});

describe("the sponsor dialog", () => {
    const renderRoot = () =>
        render(
            <LanguageProvider>
                <SupportRoot>
                    <SupportButton />
                </SupportRoot>
            </LanguageProvider>,
        );

    it("opens from the heart with both sponsor links, and a code makes the learner a supporter", async () => {
        verifies(true);
        renderRoot();
        fireEvent.click(screen.getByRole("button", { name: t("support.nav") }));
        expect(screen.getByRole("link", { name: t("support.github") })).toHaveAttribute(
            "href",
            "https://github.com/sponsors/MikaStiebitz",
        );
        expect(screen.getByRole("link", { name: t("support.coffee") })).toBeInTheDocument();

        fireEvent.click(screen.getByRole("button", { name: t("support.redeem.toggle") }));
        fireEvent.change(screen.getByLabelText(t("support.redeem.label")), { target: { value: "GM1.a.b" } });
        await act(async () => {
            fireEvent.click(screen.getByRole("button", { name: t("support.redeem.submit") }));
        });
        expect(screen.getByText("Thank you, Ada!")).toBeInTheDocument();
        expect(screen.getByRole("button", { name: t("support.nav.supporter"), hidden: true })).toBeInTheDocument();
    });

    it("says so when the code is wrong", async () => {
        verifies(false);
        renderRoot();
        fireEvent.click(screen.getByRole("button", { name: t("support.nav") }));
        fireEvent.click(screen.getByRole("button", { name: t("support.redeem.toggle") }));
        fireEvent.change(screen.getByLabelText(t("support.redeem.label")), { target: { value: "wrong" } });
        await act(async () => {
            fireEvent.click(screen.getByRole("button", { name: t("support.redeem.submit") }));
        });
        expect(screen.getByRole("alert")).toHaveTextContent(t("support.redeem.error.invalid"));
    });
});

describe("the ask", () => {
    const renderCard = () =>
        render(
            <LanguageProvider>
                <SupportCard />
            </LanguageProvider>,
        );

    it("appears under a solved level once the learner has got something out of the app", () => {
        vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
        saveProgress(5);
        saveDueNudge();
        renderCard();
        expect(screen.queryByText(t("support.card.title"))).not.toBeInTheDocument();
        act(() => void vi.advanceTimersByTime(2000));
        expect(screen.getByText(t("support.card.title"))).toBeInTheDocument();
        // Showing it counted as an ask: the next one waits.
        expect(JSON.parse(localStorage.getItem(NUDGE_KEY)!)).toMatchObject({ shown: 1 });
    });

    it("waits for five solved levels", () => {
        vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
        saveProgress(4);
        saveDueNudge();
        renderCard();
        act(() => void vi.advanceTimersByTime(5000));
        expect(screen.queryByText(t("support.card.title"))).not.toBeInTheDocument();
    });

    it("never asks a supporter", async () => {
        vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
        saveProgress(8);
        saveDueNudge();
        localStorage.setItem(SUPPORTER_KEY, JSON.stringify({ since: "2026-12-01T00:00:00.000Z" }));
        renderCard();
        act(() => void vi.advanceTimersByTime(5000));
        expect(screen.queryByText(t("support.card.title"))).not.toBeInTheDocument();
    });

    it("stays quiet while a dialog is open and keeps the schedule untouched", () => {
        vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
        saveProgress(6);
        saveDueNudge();
        const dialog = document.createElement("div");
        dialog.setAttribute("role", "dialog");
        document.body.append(dialog);
        renderCard();
        act(() => void vi.advanceTimersByTime(5000));
        expect(screen.queryByText(t("support.card.title"))).not.toBeInTheDocument();
        expect(JSON.parse(localStorage.getItem(NUDGE_KEY)!)).toMatchObject({ shown: 0 });
        dialog.remove();
    });
});

describe("the Barista look", () => {
    it("shows only for a supporter who switched it on, and the boot script agrees", () => {
        applyBarista(true);
        expect(document.documentElement).toHaveAttribute("data-sql-barista");
        applyBarista(false);
        expect(document.documentElement).not.toHaveAttribute("data-sql-barista");

        // Switch on, but no supporter record: nothing.
        localStorage.setItem(BARISTA_KEY, "1");
        new Function(BARISTA_BOOT_SCRIPT)();
        expect(document.documentElement).not.toHaveAttribute("data-sql-barista");

        localStorage.setItem(SUPPORTER_KEY, JSON.stringify({ since: "2026-12-01T00:00:00.000Z" }));
        new Function(BARISTA_BOOT_SCRIPT)();
        expect(document.documentElement).toHaveAttribute("data-sql-barista");

        localStorage.setItem(SUPPORTER_KEY, "{broken");
        document.documentElement.removeAttribute("data-sql-barista");
        expect(() => new Function(BARISTA_BOOT_SCRIPT)()).not.toThrow();
    });

    it("is a row in the shop for a supporter, and not for anybody else", () => {
        const { unmount } = render(
            <LanguageProvider>
                <ul>
                    <BaristaTile />
                </ul>
            </LanguageProvider>,
        );
        expect(screen.queryByTestId("shop-item-barista")).not.toBeInTheDocument();
        unmount();

        localStorage.setItem(SUPPORTER_KEY, JSON.stringify({ since: "2026-12-01T00:00:00.000Z" }));
        render(
            <LanguageProvider>
                <ul>
                    <BaristaTile />
                </ul>
            </LanguageProvider>,
        );
        const toggle = screen.getByRole("switch", { name: t("support.barista.name") });
        expect(toggle).toHaveAttribute("aria-checked", "false");
        fireEvent.click(toggle);
        expect(localStorage.getItem(BARISTA_KEY)).toBe("1");
        expect(toggle).toHaveAttribute("aria-checked", "true");
        setBarista(false);
        expect(localStorage.getItem(BARISTA_KEY)).toBeNull();
    });

    it("sits in the shop's Looks sheet for a supporter", () => {
        localStorage.setItem(SUPPORTER_KEY, JSON.stringify({ since: "2026-12-01T00:00:00.000Z" }));
        render(
            <LanguageProvider>
                <ShopPage />
            </LanguageProvider>,
        );
        expect(screen.getByTestId("shop-item-barista")).toBeInTheDocument();
    });
});

describe(".coffee", () => {
    it("pours a cup for a supporter and an empty one for everybody else", () => {
        const tr = (key: keyof typeof en) => en[key];
        expect(coffeeLines(tr).join("\n")).toContain(en["support.coffee.guest"]);
        localStorage.setItem(SUPPORTER_KEY, JSON.stringify({ since: "2026-12-01T00:00:00.000Z" }));
        expect(coffeeLines(tr).join("\n")).toContain(en["support.coffee.supporter"]);
    });
});

describe("the texts", () => {
    it("has every support string in German, without leftovers", () => {
        for (const key of Object.keys(en).filter(key => key.startsWith("support."))) {
            expect(de[key as keyof typeof en], key).toBeTruthy();
        }
    });
});

describe("Pro comes before donating", () => {
    /** The dialog inside an account layer whose Worker does or does not sell Pro. */
    const openWithShop = (enabled: boolean) => {
        resetShopOpenForTests();
        const catalog = { enabled, currency: "eur", pro: { sku: "pro", amount: 500 } };
        const fetch = vi.fn(async () => new Response(JSON.stringify(catalog), { status: 200 }));
        render(
            <LanguageProvider>
                <AccountServicesProvider
                    baseUrl="https://api.example.test"
                    language="en"
                    session={null}
                    onSession={() => undefined}
                    fetch={fetch}>
                    <SupportRoot>
                        <SupportButton />
                    </SupportRoot>
                </AccountServicesProvider>
            </LanguageProvider>,
        );
        fireEvent.click(screen.getByRole("button", { name: t("support.nav") }));
        return fetch;
    };

    it("offers Pro above the donation links while Pro is on sale", async () => {
        openWithShop(true);
        const pro = await screen.findByRole("link", { name: "Get Pro" });
        const sponsor = screen.getByRole("link", { name: t("support.github") });
        expect(pro).toHaveAttribute("href", "https://devmastery.org/pro");
        expect(pro.compareDocumentPosition(sponsor) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    });

    it("stays the plain donation ask while Pro is not on sale", async () => {
        const fetch = openWithShop(false);
        await act(async () => {
            await vi.waitFor(() => expect(fetch).toHaveBeenCalled());
        });
        expect(screen.getByRole("link", { name: t("support.github") })).toBeInTheDocument();
        expect(screen.queryByRole("link", { name: "Get Pro" })).not.toBeInTheDocument();
    });
});
