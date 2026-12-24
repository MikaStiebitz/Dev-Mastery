import { describe, expect, it } from "vitest";

import {
    DIRECTORY,
    DIRECTORY_CHECKED,
    DIRECTORY_KINDS,
    DIRECTORY_TOPICS,
    POPULARITY_SOURCES,
    type DirectoryEntry,
} from "~/content/directory";
import { EMPTY_FILTER, filterDirectory, filterFromSearch, hostOf, kindCounts, searchFromFilter } from "~/lib/directory";
import { directoryDe, directoryEn } from "~/translations/directory";

describe("directory content", () => {
    it("has unique, slug-shaped ids", () => {
        const ids = DIRECTORY.map(entry => entry.id);
        expect(new Set(ids).size).toBe(ids.length);
        for (const id of ids) expect(id).toMatch(/^[a-z0-9][a-z0-9-]*$/);
    });

    it("links every entry and source over https", () => {
        for (const entry of DIRECTORY) expect(entry.url, entry.id).toMatch(/^https:\/\/[^\s]+$/);
        for (const source of POPULARITY_SOURCES) expect(source.href).toMatch(/^https:\/\//);
    });

    it("has de and en text for every entry", () => {
        for (const entry of DIRECTORY) {
            for (const text of [entry.what, entry.useFor]) {
                expect(text.en.trim(), entry.id).not.toBe("");
                expect(text.de.trim(), entry.id).not.toBe("");
                expect(text.de, `${entry.id}: German is not a copy`).not.toBe(text.en);
            }
        }
    });

    it("fills every kind and uses only known topics", () => {
        for (const kind of DIRECTORY_KINDS) {
            expect(DIRECTORY.filter(entry => entry.kind === kind).length, kind).toBeGreaterThanOrEqual(4);
        }
        for (const entry of DIRECTORY) {
            expect(entry.topics.length, entry.id).toBeGreaterThan(0);
            for (const topic of entry.topics) expect(DIRECTORY_TOPICS, entry.id).toContain(topic);
        }
    });

    it("writes official plugin installs in the marketplace form", () => {
        for (const entry of DIRECTORY.filter(e => e.kind === "plugin" && e.install?.startsWith("/plugin install"))) {
            expect(entry.install, entry.id).toMatch(/^\/plugin install [a-z0-9-]+@[a-z0-9-]+$/);
        }
    });

    it("has a valid check date", () => {
        expect(DIRECTORY_CHECKED).toMatch(/^\d{4}-\d{2}-\d{2}$/);
        expect(Number.isNaN(Date.parse(DIRECTORY_CHECKED))).toBe(false);
    });

    it("has the same translation keys in both languages", () => {
        expect(Object.keys(directoryDe).sort()).toEqual(Object.keys(directoryEn).sort());
        for (const [key, value] of Object.entries(directoryDe)) expect(value.trim(), key).not.toBe("");
    });
});

describe("directory filters", () => {
    it("shows everything with the empty filter", () => {
        expect(filterDirectory(EMPTY_FILTER, "en")).toHaveLength(DIRECTORY.length);
    });

    it("filters by kind, topic, top and query, case and accent folded", () => {
        expect(filterDirectory({ ...EMPTY_FILTER, kind: "mcp" }, "en").every(e => e.kind === "mcp")).toBe(true);
        expect(
            filterDirectory({ ...EMPTY_FILTER, topic: "browser" }, "en").every(e => e.topics.includes("browser")),
        ).toBe(true);
        expect(filterDirectory({ ...EMPTY_FILTER, topOnly: true }, "en").every(e => e.top)).toBe(true);
        const hits = filterDirectory({ ...EMPTY_FILTER, query: "PLAYWRIGHT" }, "en").map(e => e.id);
        expect(hits).toContain("playwright-mcp");
        expect(filterDirectory({ ...EMPTY_FILTER, query: "zzz-no-such-tool" }, "en")).toEqual([]);
    });

    it("finds a word however it is typed, and the English word in every language", () => {
        const entry: DirectoryEntry = {
            ...DIRECTORY[0]!,
            id: "sample",
            name: "Sample",
            what: {
                en: "Checks the browser",
                de: "Prüft den Browser",
                es: "Hace una revisión automática",
                tr: "Tarayıcı işlerini denetler",
                fa: "بررسی‌های مرورگر",
                hi: "ब्राउज़र की जाँच",
            },
        };
        const finds = (query: string, language: string) =>
            filterDirectory({ ...EMPTY_FILTER, query }, language, [entry]).length === 1;
        expect(finds("REVISION automatica", "es")).toBe(true);
        expect(finds("tarayici", "tr")).toBe(true);
        expect(finds("TARAYICI İŞLERİNİ", "tr")).toBe(true);
        // Without the half-space, and with the letters of an Arabic keyboard
        expect(finds("بررسیهاي", "fa")).toBe(true);
        expect(finds("जाँच", "hi")).toBe(true);
        for (const language of ["en", "es", "tr", "fa", "hi"]) expect(finds("browser", language), language).toBe(true);
        expect(finds("revisión", "en")).toBe(false);
    });

    it("counts kinds under the other filters", () => {
        const counts = kindCounts({ ...EMPTY_FILTER, kind: "skill" }, "en");
        expect(counts.all).toBe(DIRECTORY.length);
        expect(DIRECTORY_KINDS.reduce((sum, kind) => sum + counts[kind], 0)).toBe(counts.all);
    });

    it("round-trips filters through the URL and ignores unknown values", () => {
        const filter = { ...EMPTY_FILTER, kind: "plugin" as const, topic: "workflow" as const, query: "review" };
        expect(filterFromSearch(searchFromFilter(filter))).toEqual(filter);
        expect(filterFromSearch("?kind=nope&topic=nope")).toEqual(EMPTY_FILTER);
        expect(searchFromFilter(EMPTY_FILTER)).toBe("");
    });

    it("shows hosts without www", () => {
        expect(hostOf("https://www.example.com/x")).toBe("example.com");
    });
});
