import { act, render } from "@testing-library/react";
import { mergeExtras, sanitizeExtras } from "@mastery/account/extras";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { AccountRoot } from "~/components/account/AccountRoot";
import { LanguageProvider } from "~/contexts/LanguageContext";
import { ARCADE_KEY } from "~/lib/arcade/games";
import { CERTIFICATE_ISSUED_KEY, CERTIFICATE_KEPT_KEY, issueCertificate, rememberCertificate } from "~/lib/certificate";
import { EXAM_RESULTS_KEY } from "~/lib/exam/results";
import { SQL_EXTRAS_APP, sqlExtrasSource } from "~/lib/extrasSync";
import { SHOP_KEY } from "~/lib/shop";

import { findExtrasApp } from "../../../../worker/src/extras";

vi.mock("next/navigation", () => ({ usePathname: () => "/" }));
vi.mock("~/env", async importOriginal => ({
    ...(await importOriginal<typeof import("~/env")>()),
    ACCOUNT_API_URL: "https://api.test",
}));

const EXAM = {
    passed: true,
    passedAt: "2026-12-01T10:00:00.000Z",
    bestSolved: 4,
    total: 4,
    attempts: 1,
    lastTaskIds: ["exam-b-price-band"],
};

beforeEach(() => localStorage.clear());
afterEach(() => {
    localStorage.clear();
    vi.unstubAllGlobals();
    vi.useRealTimers();
});

describe("SQL Mastery's extras", () => {
    it("names the same courses, shop items and arcade games as the Worker", () => {
        const worker = findExtrasApp("sql")!;
        expect([...worker.courses].sort()).toEqual([...SQL_EXTRAS_APP.courses].sort());
        expect([...worker.shopItems].sort()).toEqual([...SQL_EXTRAS_APP.shopItems].sort());
        expect([...worker.arcadeGames].sort()).toEqual([...SQL_EXTRAS_APP.arcadeGames].sort());
    });

    it("reads what the stores hold and never includes the name a certificate was issued to", () => {
        localStorage.setItem(EXAM_RESULTS_KEY, JSON.stringify({ beginner: EXAM }));
        localStorage.setItem(
            SHOP_KEY,
            JSON.stringify({ version: 1, owned: ["zebra", "dusk"], theme: "dusk", zebra: true, wide: false }),
        );
        localStorage.setItem(
            ARCADE_KEY,
            JSON.stringify({ version: 1, games: { "bug-hunt": { best: 40, plays: 2, paid: true } } }),
        );
        issueCertificate("beginner", "Ada Lovelace", new Date("2026-12-02T12:00:00Z"));

        const extras = sqlExtrasSource.read();
        expect(extras.exams.beginner).toEqual(EXAM);
        expect(extras.shop.owned).toEqual(["zebra", "dusk"]);
        expect(extras.arcade["bug-hunt"]).toEqual({ best: 40, plays: 2, paid: true });
        expect(extras.certificates).toEqual({ kept: ["beginner"], issued: { beginner: "2026-12-02" } });
        expect(JSON.stringify(extras)).not.toContain("Lovelace");
    });

    it("takes in what the account has without switching anything on or losing anything here", () => {
        localStorage.setItem(
            SHOP_KEY,
            JSON.stringify({ version: 1, owned: ["wide"], theme: null, zebra: false, wide: true }),
        );
        localStorage.setItem(
            ARCADE_KEY,
            JSON.stringify({ version: 1, games: { "bug-hunt": { best: 90, plays: 5, paid: true } } }),
        );
        issueCertificate("beginner", "Ada", new Date("2026-12-05T12:00:00Z"));

        const account = sanitizeExtras(
            {
                exams: { "sql-advanced": EXAM },
                certificates: {
                    kept: ["sql-advanced"],
                    issued: { beginner: "2026-12-01", "sql-advanced": "2026-12-03" },
                },
                shop: { owned: ["zebra", "copper"] },
                arcade: {
                    "bug-hunt": { best: 50, plays: 9, paid: true },
                    "clause-order": { best: 12, plays: 1, paid: true },
                },
            },
            SQL_EXTRAS_APP,
        );
        sqlExtrasSource.write(mergeExtras(sqlExtrasSource.read(), account, SQL_EXTRAS_APP));

        const shop = JSON.parse(localStorage.getItem(SHOP_KEY)!);
        expect(shop.owned).toEqual(["wide", "zebra", "copper"]);
        expect(shop).toMatchObject({ theme: null, zebra: false, wide: true }); // choices stay per device
        const arcade = JSON.parse(localStorage.getItem(ARCADE_KEY)!);
        expect(arcade.games["bug-hunt"]).toEqual({ best: 90, plays: 9, paid: true });
        expect(arcade.games["clause-order"]).toEqual({ best: 12, plays: 1, paid: true });
        expect(JSON.parse(localStorage.getItem(EXAM_RESULTS_KEY)!)["sql-advanced"].passed).toBe(true);
        expect(JSON.parse(localStorage.getItem(CERTIFICATE_KEPT_KEY)!)).toEqual(["beginner", "sql-advanced"]); // issued here counts as kept
        const issued = JSON.parse(localStorage.getItem(CERTIFICATE_ISSUED_KEY)!);
        expect(issued.beginner).toEqual({ date: "2026-12-01", name: "Ada" }); // earlier date, own name
        expect(issued["sql-advanced"]).toEqual({ date: "2026-12-03", name: "" });
    });

    it("carries a purchase, an exam and a certificate to a second browser through the account", async () => {
        // The account, as the Worker keeps it: a merge of everything any device sent.
        let stored = sanitizeExtras({}, SQL_EXTRAS_APP);
        const posts: unknown[] = [];
        vi.stubGlobal(
            "fetch",
            vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
                const path = new URL(String(input)).pathname;
                const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status });
                if (path === "/v1/extras/sql") {
                    posts.push(JSON.parse(String(init?.body)));
                    stored = mergeExtras(stored, sanitizeExtras(posts.at(-1), SQL_EXTRAS_APP), SQL_EXTRAS_APP);
                    return json(stored);
                }
                if (path === "/v1/apps/sql/state") return json({ app: "sql", levels: {}, cursor: null });
                return json({ error: "not_found" }, 404);
            }),
        );
        const signIn = () => {
            localStorage.setItem("sql-mastery-token", "tok");
            localStorage.setItem("sql-mastery-username", "mika");
        };
        const open = async () => {
            const view = render(
                <LanguageProvider>
                    <AccountRoot>
                        <span>app</span>
                    </AccountRoot>
                </LanguageProvider>,
            );
            await act(async () => {
                await new Promise(resolve => setTimeout(resolve, 50));
            });
            return view;
        };

        // Browser one: a purchase, an exam pass and a certificate, then the page loads signed in.
        signIn();
        localStorage.setItem(EXAM_RESULTS_KEY, JSON.stringify({ beginner: EXAM }));
        localStorage.setItem(
            SHOP_KEY,
            JSON.stringify({ version: 1, owned: ["legend"], theme: null, zebra: false, wide: false }),
        );
        rememberCertificate("beginner");
        (await open()).unmount();
        expect(stored.shop.owned).toEqual(["legend"]);
        expect(stored.exams.beginner?.passed).toBe(true);
        expect(stored.certificates.kept).toEqual(["beginner"]);

        // Browser two: nothing here, signs in, and has all of it.
        localStorage.clear();
        signIn();
        (await open()).unmount();
        expect(JSON.parse(localStorage.getItem(SHOP_KEY)!).owned).toEqual(["legend"]);
        expect(JSON.parse(localStorage.getItem(EXAM_RESULTS_KEY)!).beginner.passed).toBe(true);
        expect(JSON.parse(localStorage.getItem(CERTIFICATE_KEPT_KEY)!)).toEqual(["beginner"]);
    });

    it("sends nothing while signed out", async () => {
        const fetchMock = vi.fn(async () => new Response("{}", { status: 404 }));
        vi.stubGlobal("fetch", fetchMock);
        localStorage.setItem(
            SHOP_KEY,
            JSON.stringify({ version: 1, owned: ["legend"], theme: null, zebra: false, wide: false }),
        );
        render(
            <LanguageProvider>
                <AccountRoot>
                    <span>app</span>
                </AccountRoot>
            </LanguageProvider>,
        );
        await act(async () => {
            await new Promise(resolve => setTimeout(resolve, 50));
        });
        expect(fetchMock).not.toHaveBeenCalled();
    });
});
