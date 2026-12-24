import "@testing-library/jest-dom/vitest";
import { readFileSync } from "fs";
import path from "path";

import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { SHARE_UI_KEYS } from "@mastery/ui/share/adapter";
import { SHARE_COLOR_TOKENS, hexToRgb, oklchToRgb, readOklchToken } from "@mastery/ui/share/palette";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { ShareLevelButton, ShareProgressButton } from "~/components/share/ShareButtons";
import { ALL_LEVELS, findLevel } from "~/content";
import { LanguageProvider } from "~/contexts/LanguageContext";
import { sqlShareAdapter } from "~/lib/share/adapter";
import { buildLevelCard, buildProgressCard } from "~/lib/share/buildCards";
import { kindOf, type SqlShareCard } from "~/lib/share/kinds";
import { SHARE_COLORS } from "~/lib/share/palette";
import { layoutQuery, tokenize } from "~/lib/share/sqlArt";
import { PROGRESS_KEY } from "~/lib/progress";
import fa from "~/locales/fa.json";
import { de } from "~/translations/de";
import { en } from "~/translations/en";

vi.mock("next/navigation", () => ({ usePathname: () => "/", useSearchParams: () => new URLSearchParams() }));

const pick = (text: { en: string; de: string }) => text.en;
const t = (key: string) => (en as Record<string, string>)[key] ?? key;
const entry = findLevel(ALL_LEVELS[2]!.level.id)!;

const query = "SELECT name, price FROM products WHERE price > 20 ORDER BY price DESC LIMIT 3;";
const result = {
    columns: ["name", "price"],
    rows: [["a", 1]],
    types: [],
    display: [
        ["Mouse", "24.90"],
        ["Keyboard", "79.00"],
        ["Cable", "NULL"],
    ],
    truncated: false,
};
const levelCard = () => buildLevelCard({ entry, stars: 3, query, result: result as never, pick });
const progressCard = () =>
    buildProgressCard({
        progress: {
            version: 1,
            levels: Object.fromEntries(
                ALL_LEVELS.slice(0, 5).map(item => [item.level.id, { stars: 3, at: "2026-12-07T00:00:00.000Z" }]),
            ),
        },
        pick,
        t,
    });

describe("share card palette", () => {
    const css = readFileSync(path.resolve(__dirname, "../styles/theme.css"), "utf8");
    for (const [key, token] of Object.entries(SHARE_COLOR_TOKENS)) {
        it(`${key} matches --color-${token} in theme.css`, () => {
            const expected = oklchToRgb(readOklchToken(css, token));
            const actual = hexToRgb(SHARE_COLORS[key as keyof typeof SHARE_COLORS]);
            actual.forEach((channel, i) => expect(Math.abs(channel - expected[i]!)).toBeLessThanOrEqual(1));
        });
    }
});

describe("share strings", () => {
    it("have every key the dialog reads, and every format hint, in both languages", () => {
        for (const dictionary of [en, de] as Record<string, string>[]) {
            for (const key of SHARE_UI_KEYS) expect(dictionary[key], key).toBeTruthy();
            for (const format of ["landscape", "square", "story"]) {
                expect(dictionary[`share.format.${format}`]).toBeTruthy();
                expect(dictionary[`share.format.hint.${format}`]).toBeTruthy();
            }
        }
    });

    it("keep the placeholders of the English text in the German one", () => {
        const placeholders = (text: string) => (text.match(/\{\w+\}/g) ?? []).sort();
        for (const key of Object.keys(en).filter(item => item.startsWith("share."))) {
            expect(placeholders((de as Record<string, string>)[key]!), key).toEqual(
                placeholders((en as Record<string, string>)[key]!),
            );
        }
    });
});

describe("cards", () => {
    it("links a level card to the level itself and names the file after it", () => {
        const card = levelCard();
        expect(kindOf(card).url(card)).toBe(`https://sqlmastery.app/levels/${entry.level.id}/`);
        expect(sqlShareAdapter.filename(card, "square")).toMatch(/^sqlmastery-level-\d-\d\d-square\.png$/);
        expect(sqlShareAdapter.text(card, t, "en")).toContain(pick(entry.level.title));
        expect(sqlShareAdapter.text(card, t, "en")).toContain("★★★");
    });

    it("keeps the course behind the level number in Persian, without a mark that turns the two around", () => {
        const persian = (key: string) => (fa.ui as Record<string, string>)[key] ?? key;
        const card = { ...levelCard(), levelCode: "1.03", courseName: "پایه‌ها" };
        const hero = kindOf(card).hero(card, { t: persian, language: "fa" });
        expect(hero.kicker).toBe("مرحلهٔ 1.03 · پایه‌ها");
    });

    it("links an arcade score to the arcade", () => {
        const card = arcadeCard(640, 900);
        expect(kindOf(card).url(card)).toBe("https://sqlmastery.app/arcade/");
        expect(kindOf(card).filenameSubject(card)).toBe("arcade-join-detective");
        expect(sqlShareAdapter.text(card, t, "fa")).toContain("۶۴۰");
    });

    it("links the progress card to the home page and counts everything done", () => {
        const card = progressCard();
        expect(kindOf(card).url(card)).toBe("https://sqlmastery.app/");
        expect(card.levelsDone).toBe(5);
        expect(card.xp).toBe(50);
        expect(card.stars).toBe(15);
        expect(card.rankName).toBeTruthy();
        expect(card.stages.reduce((sum, stage) => sum + stage.done, 0)).toBe(5);
    });

    it("keeps six columns and a dozen rows of a result at most", () => {
        const wide = buildLevelCard({
            entry,
            stars: 2,
            query,
            result: {
                columns: Array.from({ length: 9 }, (_, i) => `c${i}`),
                rows: [],
                types: [],
                display: Array.from({ length: 20 }, () => Array.from({ length: 9 }, () => "x")),
                truncated: false,
            },
            pick,
        });
        expect(wide.result?.columns).toHaveLength(6);
        expect(wide.result?.rows).toHaveLength(12);
        expect(wide.result?.total).toBe(20);
    });

    it("has no result for a task that changes data", () => {
        expect(
            buildLevelCard({ entry, stars: 1, query: "UPDATE t SET a = 1", result: undefined, pick }).result,
        ).toBeNull();
    });
});

describe("query layout", () => {
    const text = (lines: ReturnType<typeof layoutQuery>) => lines.map(line => line.map(token => token.text).join(""));

    it("breaks a one-line query before its clauses", () => {
        expect(text(layoutQuery(query))).toEqual([
            "SELECT name, price",
            "FROM products",
            "WHERE price > 20",
            "ORDER BY price DESC",
            "LIMIT 3;",
        ]);
    });

    it("keeps joins whole and leaves brackets, strings and function calls alone", () => {
        expect(
            text(
                layoutQuery(
                    "SELECT left(name, 2) FROM a LEFT JOIN b ON a.id = b.id WHERE x IN (SELECT y FROM z) AND n = 'from where'",
                ),
            ),
        ).toEqual([
            "SELECT left(name, 2)",
            "FROM a",
            "LEFT JOIN b ON a.id = b.id",
            "WHERE x IN (SELECT y FROM z) AND n = 'from where'",
        ]);
    });

    it("keeps the lines of a query typed over several lines", () => {
        expect(text(layoutQuery("SELECT *\n\n  FROM products;"))).toEqual(["SELECT *", "  FROM products;"]);
    });

    it("colours keywords, text, numbers and comments apart", () => {
        const kinds = tokenize("select 'a', 3 -- c").filter(token => token.kind !== "space" && token.text !== ",");
        expect(kinds.map(token => token.kind)).toEqual(["keyword", "string", "number", "comment"]);
    });
});

/** jsdom has no canvas: a context that records the calls is enough to catch crashes and unfilled placeholders. */
function recordingContext(texts: string[]) {
    const state: Record<string, unknown> = { font: "10px sans-serif", direction: "ltr" };
    return new Proxy(state, {
        get(target, prop: string) {
            if (prop in target) return target[prop];
            if (prop === "measureText") {
                return (text: string) => {
                    const size = Number(/(\d+(?:\.\d+)?)px/.exec(String(target.font))?.[1] ?? 10);
                    return { width: Array.from(text).length * size * 0.6 };
                };
            }
            if (prop === "createLinearGradient") return () => ({ addColorStop() {} });
            return (...args: unknown[]) => {
                if (prop === "fillText") texts.push(String(args[0]));
            };
        },
        set(target, prop: string, value) {
            target[prop] = value;
            return true;
        },
    });
}

const arcadeCard = (score: number, previousBest: number): SqlShareCard => ({
    kind: "arcade",
    gameId: "join-detective",
    gameName: "Join Detective",
    score,
    previousBest,
});

describe("drawing", () => {
    let texts: string[] = [];
    beforeEach(() => {
        texts = [];
        vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockImplementation(
            () => recordingContext(texts) as unknown as CanvasRenderingContext2D,
        );
        vi.spyOn(HTMLCanvasElement.prototype, "toBlob").mockImplementation(callback =>
            callback(new Blob(["png"], { type: "image/png" })),
        );
    });
    afterEach(() => vi.restoreAllMocks());

    const cards: [string, () => SqlShareCard][] = [
        ["a level", levelCard],
        ["a level that changed data", () => ({ ...levelCard(), result: null })],
        ["progress", progressCard],
        ["an arcade score", () => arcadeCard(640, 900)],
        ["an arcade best", () => arcadeCard(1210, 900)],
    ];

    for (const [name, make] of cards) {
        for (const format of ["landscape", "square", "story"]) {
            for (const [language, dictionary] of [
                ["en", en],
                ["de", de],
            ] as const) {
                it(`draws ${name} as ${format} in ${language} with every placeholder filled`, async () => {
                    const translate = (key: string) => (dictionary as Record<string, string>)[key] ?? key;
                    const blob = await sqlShareAdapter.render(make(), format, { t: translate, language });
                    expect(blob.size).toBeGreaterThan(0);
                    expect(texts.length).toBeGreaterThan(5);
                    for (const drawn of texts) expect(drawn).not.toMatch(/\{\w+\}|^share\./);
                });
            }
        }
    }

    it("draws the query and the result on the level card", async () => {
        await sqlShareAdapter.render(levelCard(), "square", { t, language: "en" });
        expect(texts).toContain("SELECT");
        expect(texts).toContain("Mouse");
        expect(texts).toContain("NULL");
        expect(texts).toContain("SQLMastery");
    });

    it("refuses a format its kind does not know", async () => {
        await expect(sqlShareAdapter.render(levelCard(), "certificate", { t, language: "en" })).rejects.toThrow();
    });
});

describe("the share buttons", () => {
    beforeEach(() => {
        localStorage.clear();
        vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockImplementation(
            () => recordingContext([]) as unknown as CanvasRenderingContext2D,
        );
        vi.spyOn(HTMLCanvasElement.prototype, "toBlob").mockImplementation(callback =>
            callback(new Blob(["png"], { type: "image/png" })),
        );
        URL.createObjectURL ??= () => "blob:test";
        URL.revokeObjectURL ??= () => {};
    });
    afterEach(() => {
        cleanup();
        vi.restoreAllMocks();
    });

    it("opens the dialog for a solved level with its link and caption", async () => {
        render(
            <LanguageProvider>
                <ShareLevelButton entry={entry} stars={3} query={query} result={undefined} />
            </LanguageProvider>,
        );
        fireEvent.click(screen.getByRole("button", { name: "Share this level" }));
        expect(await screen.findByText("Show off this level")).toBeInTheDocument();
        expect((screen.getByLabelText("Caption") as HTMLTextAreaElement).value).toContain(pick(entry.level.title));
        await waitFor(() => expect(screen.getByRole("img")).toBeInTheDocument());
        const link = screen.getByRole("link", { name: "Share on LinkedIn" });
        expect(link.getAttribute("href")).toContain(
            encodeURIComponent(`https://sqlmastery.app/levels/${entry.level.id}/`),
        );
    });

    it("builds the progress card from what is stored when it is pressed", async () => {
        localStorage.setItem(
            PROGRESS_KEY,
            JSON.stringify({
                version: 1,
                levels: { [ALL_LEVELS[0]!.level.id]: { stars: 2, at: "2026-12-07T00:00:00.000Z" } },
            }),
        );
        render(
            <LanguageProvider>
                <ShareProgressButton />
            </LanguageProvider>,
        );
        fireEvent.click(screen.getByRole("button", { name: "Share progress" }));
        expect(await screen.findByText("Share your progress")).toBeInTheDocument();
        expect((screen.getByLabelText("Caption") as HTMLTextAreaElement).value).toMatch(/1 SQL levels? done/);
    });
});
