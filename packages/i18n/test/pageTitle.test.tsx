import { act, cleanup, render, screen, waitFor } from "@testing-library/react";
import { globSync, readFileSync } from "node:fs";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { createI18n, type PageTitleProps } from "../src/createI18n";
import { createLanguageSet } from "../src/languages";
import { L } from "../src/text";

const { LanguageProvider, useLanguage, PageTitle } = createI18n({
    languages: createLanguageSet(["de", "en"], "en"),
    dictionaries: {
        en: { achievements: "Achievements", exam: "Final exam: {course}" },
        de: { achievements: "Erfolge", exam: "Abschlussprüfung: {course}" },
    },
    fallbackLanguage: "en",
    storageKey: "title-language",
    explicitKey: "title-language-explicit",
});

function Page(props: PageTitleProps) {
    const { setLanguage } = useLanguage();
    return (
        <>
            <PageTitle app="Shell Mastery" {...props} />
            <button onClick={() => setLanguage("en")}>en</button>
            <button onClick={() => setLanguage("de")}>de</button>
        </>
    );
}

const show = (props: PageTitleProps) =>
    render(
        <LanguageProvider>
            <Page {...props} />
        </LanguageProvider>,
    );
const pick = (language: string) => act(() => screen.getByRole("button", { name: language }).click());

describe("PageTitle", () => {
    beforeEach(() => {
        localStorage.clear();
        vi.spyOn(navigator, "languages", "get").mockReturnValue(["en-US"]);
        document.title = "Achievements and stars · Shell Mastery";
    });
    afterEach(() => {
        cleanup();
        vi.restoreAllMocks();
    });

    it("leaves the title of the static page alone in English and brings it back", () => {
        show({ id: "achievements" });
        expect(document.title).toBe("Achievements and stars · Shell Mastery");
        pick("de");
        expect(document.title).toBe("Erfolge · Shell Mastery");
        pick("en");
        expect(document.title).toBe("Achievements and stars · Shell Mastery");
    });

    it("sets the title again when the router writes the English one", async () => {
        show({ id: "exam", course: L("Pipes and filters", "Pipes und Filter") });
        pick("de");
        expect(document.title).toBe("Abschlussprüfung: Pipes und Filter · Shell Mastery");
        document.title = "Pipes and filters final exam · Shell Mastery";
        await waitFor(() => expect(document.title).toBe("Abschlussprüfung: Pipes und Filter · Shell Mastery"));
        pick("en");
        expect(document.title).toBe("Pipes and filters final exam · Shell Mastery");
    });

    it("shows texts of the content without the backticks around their code", () => {
        show({ texts: [L("What `ls` shows", "Was `ls` zeigt"), L("Basics", "Grundlagen")] });
        pick("de");
        expect(document.title).toBe("Was ls zeigt · Grundlagen · Shell Mastery");
    });

    it("is on every page of every app that shares this runtime", () => {
        const apps = path.resolve(__dirname, "../../../apps");
        const pages = globSync("*/src/app/**/{page,not-found}.tsx", { cwd: apps }).filter(
            // The hub has a table of its own, and Git Mastery keeps its English titles
            page => !/^(?:hub|git-mastery)\//.test(page.replaceAll("\\", "/")),
        );
        expect(pages.length).toBeGreaterThan(80);
        expect(pages.filter(page => !readFileSync(path.join(apps, page), "utf8").includes("<PageTitle"))).toEqual([]);
    });
});
