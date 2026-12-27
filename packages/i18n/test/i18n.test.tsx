import { act, cleanup, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { createI18n } from "../src/createI18n";
import { fillTemplate } from "../src/fillTemplate";
import { createLanguageSet } from "../src/languages";
import { L, loadedCatalog, localize, textId, type Catalog } from "../src/text";

const languages = createLanguageSet(["de", "en"], "en");
const { LanguageProvider, useLanguage, translate } = createI18n({
    languages,
    dictionaries: {
        en: { hello: "Hello", onlyEn: "Only English", empty: "Fallback for empty" },
        de: { hello: "Hallo", empty: "" },
    },
    fallbackLanguage: "en",
    storageKey: "test-language",
    explicitKey: "test-language-explicit",
});

function Probe() {
    const { language, setLanguage, t } = useLanguage();
    return (
        <div>
            <span data-testid="language">{language}</span>
            <span data-testid="hello">{t("hello")}</span>
            <button onClick={() => setLanguage("de")}>de</button>
        </div>
    );
}

const setNavigatorLanguages = (languagesList: string[]) => {
    vi.spyOn(navigator, "languages", "get").mockReturnValue(languagesList);
};

describe("createLanguageSet", () => {
    it("keeps only the app's languages and their detection rules", () => {
        expect(languages.LANGUAGES.map(language => language.code)).toEqual(["de", "en"]);
        expect(languages.isLanguage("de")).toBe(true);
        expect(languages.isLanguage("tr")).toBe(false);
        expect(languages.detectLanguage(["tr-TR"], "Europe/Istanbul")).toBe("en");
        expect(languages.detectLanguage(["fr-FR"], "Europe/Vienna")).toBe("de");
    });

    it("uses the app's own default", () => {
        const germanFirst = createLanguageSet(["de", "en"], "de");
        expect(germanFirst.detectLanguage(["ja-JP"])).toBe("de");
    });
});

describe("translate", () => {
    it("leaves the marks of a text with placeholders to the filling, which knows the values", () => {
        const persian = createI18n({
            languages: createLanguageSet(["en", "fa"], "en"),
            dictionaries: {
                en: { left: "{n} / {total} V" },
                fa: { kicker: "مرحله {level} · {stage}", unit: "منبع 5 V", ref: "مثلاً HEAD@{1}" },
            },
            fallbackLanguage: "en",
            storageKey: "marks-language",
            explicitKey: "marks-language-explicit",
        });
        const kicker = persian.translate("fa", "kicker");
        expect(kicker).toBe("مرحله {level} · {stage}");
        expect(fillTemplate(kicker, { level: "3", stage: "شاخه‌ها" }, "fa")).toBe("مرحله 3 · شاخه‌ها");
        expect(persian.translate("fa", "left")).toBe("{n} / {total} V");
        // Nothing to fill in: ready to be shown
        expect(persian.translate("fa", "unit")).toBe("منبع \u20665 V\u2069");
        expect(persian.translate("fa", "ref")).toBe("مثلاً \u2066HEAD@{1}\u2069");
    });

    it("falls back to the fallback language, then to the key", () => {
        expect(translate("de", "hello")).toBe("Hallo");
        expect(translate("de", "onlyEn")).toBe("Only English");
        expect(translate("de", "empty")).toBe("Fallback for empty");
        expect(translate("de", "missing.key")).toBe("missing.key");
    });
});

describe("LanguageProvider", () => {
    beforeEach(() => localStorage.clear());
    afterEach(() => {
        cleanup();
        vi.restoreAllMocks();
    });

    it("detects the browser language without storing it", async () => {
        setNavigatorLanguages(["de-AT"]);
        await act(async () => {
            render(
                <LanguageProvider>
                    <Probe />
                </LanguageProvider>,
            );
        });
        expect(screen.getByTestId("language").textContent).toBe("de");
        expect(localStorage.getItem("test-language")).toBeNull();
    });

    it("stores a language the visitor picks and restores it", async () => {
        setNavigatorLanguages(["en-US"]);
        const { unmount } = render(
            <LanguageProvider>
                <Probe />
            </LanguageProvider>,
        );
        await act(async () => screen.getByRole("button", { name: "de" }).click());
        expect(screen.getByTestId("hello").textContent).toBe("Hallo");
        expect(localStorage.getItem("test-language")).toBe("de");
        expect(localStorage.getItem("test-language-explicit")).toBe("1");
        unmount();

        await act(async () => {
            render(
                <LanguageProvider>
                    <Probe />
                </LanguageProvider>,
            );
        });
        expect(screen.getByTestId("language").textContent).toBe("de");
    });

    it("takes over the language picked in another app of the same origin", async () => {
        setNavigatorLanguages(["en-US"]);
        localStorage.setItem("test-language", "en");
        localStorage.setItem("test-language-explicit", "1");
        localStorage.setItem("dev-mastery-language", "de");
        localStorage.setItem("dev-mastery-language-explicit", "1");
        await act(async () => {
            render(
                <LanguageProvider>
                    <Probe />
                </LanguageProvider>,
            );
        });
        expect(screen.getByTestId("language").textContent).toBe("de");
    });

    it("keeps its own choice when the shared one is a language it does not speak", async () => {
        setNavigatorLanguages(["en-US"]);
        localStorage.setItem("test-language", "de");
        localStorage.setItem("test-language-explicit", "1");
        localStorage.setItem("dev-mastery-language", "tr");
        localStorage.setItem("dev-mastery-language-explicit", "1");
        await act(async () => {
            render(
                <LanguageProvider>
                    <Probe />
                </LanguageProvider>,
            );
        });
        expect(screen.getByTestId("language").textContent).toBe("de");
    });

    it("writes a picked language for the other apps too", async () => {
        setNavigatorLanguages(["en-US"]);
        render(
            <LanguageProvider>
                <Probe />
            </LanguageProvider>,
        );
        await act(async () => screen.getByRole("button", { name: "de" }).click());
        expect(localStorage.getItem("dev-mastery-language")).toBe("de");
        expect(localStorage.getItem("dev-mastery-language-explicit")).toBe("1");
    });

    it("throws outside the provider", () => {
        vi.spyOn(console, "error").mockImplementation(() => {});
        expect(() => render(<Probe />)).toThrow(/within a LanguageProvider/);
    });
});

describe("fillTemplate", () => {
    it("fills every placeholder and leaves unknown ones visible", () => {
        expect(fillTemplate("{a} and {a}, {b}", { a: "x" })).toBe("x and x, {b}");
        expect(fillTemplate("{n} rows", { n: 1200 }, "de")).toBe("1.200 rows");
    });
});

describe("catalogs", () => {
    const set = createLanguageSet(["en", "de", "es", "tr", "fa", "pt-BR"], "en");
    const title = L("Catalog title", "Katalogtitel");
    /** Resolves or rejects when the test says so, like a slow download. */
    const downloads: Record<string, { done: (catalog: Catalog) => void; fail: () => void }> = {};
    const download = (language: string) => () =>
        new Promise<{ default: Catalog }>((resolve, reject) => {
            downloads[language] = {
                done: catalog => resolve({ default: catalog }),
                fail: () => reject(new Error("offline")),
            };
        });
    const app = createI18n({
        languages: set,
        dictionaries: { en: { hello: "Hello", left: "Only English" }, de: { hello: "Hallo" } },
        catalogs: {
            es: download("es"),
            tr: download("tr"),
            fa: download("fa"),
            "pt-BR": download("pt-BR"),
        },
        fallbackLanguage: "en",
        storageKey: "catalog-language",
        explicitKey: "catalog-language-explicit",
    });

    function Page() {
        const { language, setLanguage, t } = app.useLanguage();
        return (
            <div>
                <p data-testid="page">{`${language}: ${t("hello")}, ${localize(title, language)}, ${t("left")}`}</p>
                {set.LANGUAGES.map(({ code }) => (
                    <button key={code} onClick={() => setLanguage(code)}>
                        {code}
                    </button>
                ))}
            </div>
        );
    }
    const page = () => screen.getByTestId("page").textContent;
    /** The download ends and the shared packages' catalog, a real file, arrives too. */
    const finish = (language: string, ui: Catalog["ui"], text: Catalog["text"] = {}) =>
        act(async () => {
            downloads[language]!.done({ ui, text });
            await vi.waitFor(() => expect(loadedCatalog(language)).toBeDefined());
        });
    const pick = (language: string) => act(() => screen.getByRole("button", { name: language }).click());

    beforeEach(() => {
        localStorage.clear();
        setNavigatorLanguages(["en"]);
        render(
            <app.LanguageProvider>
                <Page />
            </app.LanguageProvider>,
        );
    });
    afterEach(() => {
        cleanup();
        vi.restoreAllMocks();
    });

    it("switches once the catalog is there, never to half a language", async () => {
        pick("es");
        expect(page()).toBe("en: Hello, Catalog title, Only English");
        await finish("es", { hello: "Hola" }, { [textId("Catalog title")]: "Título" });
        expect(page()).toBe("es: Hola, Título, Only English");
        expect(localStorage.getItem("catalog-language")).toBe("es");
    });

    it("shows the language asked for last, whichever download is faster", async () => {
        pick("tr");
        pick("de");
        await finish("tr", { hello: "Merhaba" });
        expect(page()).toBe("de: Hallo, Katalogtitel, Only English");
        expect(localStorage.getItem("catalog-language")).toBe("de");
        // Loaded by now: the next switch needs no download
        pick("tr");
        expect(page()).toBe("tr: Merhaba, Catalog title, Only English");
    });

    it("stays in its language when a catalog cannot be loaded, and stores a choice only once it is shown", async () => {
        pick("de");
        pick("fa");
        await act(async () => downloads.fa!.fail());
        expect(page()).toBe("de: Hallo, Katalogtitel, Only English");
        expect(localStorage.getItem("catalog-language")).toBe("de");
        expect(localStorage.getItem("dev-mastery-language")).toBe("de");
        pick("fa");
        expect(localStorage.getItem("catalog-language")).toBe("de");
        await finish("fa", { hello: "سلام" });
        expect(page()).toBe("fa: سلام, Catalog title, Only English");
        expect(localStorage.getItem("catalog-language")).toBe("fa");
        expect(localStorage.getItem("dev-mastery-language")).toBe("fa");
    });

    describe("a catalog that failed before in this page", () => {
        const reload = vi.fn();
        const fail = (language: string) => act(async () => downloads[language]!.fail());

        beforeEach(() => {
            sessionStorage.clear();
            reload.mockClear();
            vi.stubGlobal("location", { ...window.location, reload });
        });
        afterEach(() => vi.unstubAllGlobals());

        it("is asked for in a new page when it is picked again with a connection, once", async () => {
            pick("pt-BR");
            await fail("pt-BR");
            expect(reload).not.toHaveBeenCalled();
            expect(localStorage.getItem("catalog-language")).toBeNull();
            pick("pt-BR");
            await fail("pt-BR");
            expect(reload).toHaveBeenCalledOnce();
            // Not on screen, so not stored: the new page takes it from the tab's own storage
            expect(localStorage.getItem("catalog-language")).toBeNull();
            expect(sessionStorage.getItem("catalog-language-retry")).toBe("pt-BR");
            // Missing after the reload as well: no loop, however often it is picked
            pick("pt-BR");
            await fail("pt-BR");
            expect(reload).toHaveBeenCalledOnce();
        });

        it("waits for the connection", async () => {
            const online = vi.spyOn(navigator, "onLine", "get").mockReturnValue(false);
            for (let round = 0; round < 3; round += 1) {
                pick("pt-BR");
                await fail("pt-BR");
            }
            expect(reload).not.toHaveBeenCalled();
            expect(localStorage.getItem("catalog-language")).toBeNull();
            online.mockReturnValue(true);
            pick("pt-BR");
            await fail("pt-BR");
            expect(reload).toHaveBeenCalledOnce();
        });

        it("may be asked for again later, once the language has been shown", async () => {
            sessionStorage.setItem("catalog-language-retry", "pt-BR");
            pick("pt-BR");
            await finish("pt-BR", { hello: "Olá" });
            expect(page()).toBe("pt-BR: Olá, Catalog title, Only English");
            expect(sessionStorage.getItem("catalog-language-retry")).toBeNull();
        });
    });
});

describe("opening a page", () => {
    const reload = vi.fn();
    /** The catalogs that can be downloaded; every other one fails, as without a connection. */
    let reachable: Record<string, string> = {};

    /** A page load: nothing is left of the last one but the storage. */
    async function open() {
        cleanup();
        vi.resetModules();
        const [{ createI18n: create }, { useLanguageLoad }] = await Promise.all([
            import("../src/createI18n"),
            import("../src/languageLoad"),
        ]);
        const set = createLanguageSet(["en", "de", "es", "tr"], "en");
        const catalog = (code: string) => async () => {
            const hello = reachable[code];
            if (!hello) throw new Error("offline");
            return { default: { ui: { hello }, text: {} } };
        };
        const app = create({
            languages: set,
            dictionaries: { en: { hello: "Hello" }, de: { hello: "Hallo" } },
            catalogs: { es: catalog("es"), tr: catalog("tr") },
            fallbackLanguage: "en",
            storageKey: "math-language",
            explicitKey: "math-language-explicit",
        });
        function Page() {
            const { language, setLanguage, t } = app.useLanguage();
            const { loading, failed } = useLanguageLoad();
            return (
                <div>
                    <p data-testid="page">{`${language} ${t("hello")}`}</p>
                    <p data-testid="load">{loading ? `${loading}…` : failed ? `${failed}!` : ""}</p>
                    {set.LANGUAGES.map(({ code }) => (
                        <button key={code} onClick={() => setLanguage(code)}>
                            {code}
                        </button>
                    ))}
                </div>
            );
        }
        render(
            <app.LanguageProvider>
                <Page />
            </app.LanguageProvider>,
        );
        await settled();
    }
    /** Lets the downloads of a page end. */
    const settled = () => act(() => new Promise(resolve => setTimeout(resolve, 60)));
    const page = () => screen.getByTestId("page").textContent;
    const load = () => screen.getByTestId("load").textContent;
    const pick = async (language: string) => {
        act(() => screen.getByRole("button", { name: language }).click());
        const during = load();
        await settled();
        return during;
    };
    const choose = (app: string | null, shared: string | null) => {
        for (const [key, language] of [
            ["math-language", app],
            ["dev-mastery-language", shared],
        ] as const) {
            if (!language) continue;
            localStorage.setItem(key, language);
            localStorage.setItem(`${key}-explicit`, "1");
        }
    };
    const stored = () => [localStorage.getItem("math-language"), localStorage.getItem("dev-mastery-language")];

    beforeEach(() => {
        localStorage.clear();
        sessionStorage.clear();
        reachable = {};
        reload.mockClear();
        setNavigatorLanguages(["en"]);
        vi.stubGlobal("location", { ...window.location, reload });
        // Only the app's catalogs matter here. The shared packages' are real files that every new page would
        // load afresh, and on a busy machine that takes longer than `settled` waits.
        vi.doMock("../src/locales", () => ({ sharedCatalogs: {} }));
    });
    afterEach(() => {
        cleanup();
        vi.doUnmock("../src/locales");
        vi.unstubAllGlobals();
        vi.restoreAllMocks();
    });

    it("falls back to the app's own choice while the one of another app cannot be loaded", async () => {
        choose("de", "tr");
        await open();
        expect(page()).toBe("de Hallo");
        expect(stored()).toEqual(["de", "tr"]);
        // Nobody picked anything on this page
        expect(load()).toBe("");
        reachable = { tr: "Merhaba" };
        await open();
        expect(page()).toBe("tr Merhaba");
    });

    it("falls back to the browser's language when nothing else was chosen", async () => {
        setNavigatorLanguages(["de-AT"]);
        choose(null, "tr");
        await open();
        expect(page()).toBe("de Hallo");
        expect(stored()).toEqual([null, "tr"]);
    });

    it("keeps the stored choice when a picked language fails before and after the reload", async () => {
        choose("de", "de");
        await open();
        expect(await pick("es")).toBe("es…");
        expect(load()).toBe("es!");
        expect(reload).not.toHaveBeenCalled();
        await pick("es");
        expect(reload).toHaveBeenCalledOnce();
        expect(stored()).toEqual(["de", "de"]);

        await open();
        expect(page()).toBe("de Hallo");
        expect(load()).toBe("es!");
        expect(stored()).toEqual(["de", "de"]);
        expect(reload).toHaveBeenCalledOnce();

        // The next visit in this tab does not ask for it again by itself
        reachable = { es: "Hola" };
        await open();
        expect(page()).toBe("de Hallo");
        expect(load()).toBe("");
    });

    it("shows and stores the picked language once the new page can load it", async () => {
        choose("de", "de");
        await open();
        await pick("es");
        await pick("es");
        reachable = { es: "Hola" };
        await open();
        expect(page()).toBe("es Hola");
        expect(load()).toBe("");
        expect(stored()).toEqual(["es", "es"]);
        await open();
        expect(page()).toBe("es Hola");
    });

    it("drops the notice with the next pick", async () => {
        await open();
        await pick("es");
        expect(load()).toBe("es!");
        expect(await pick("de")).toBe("");
        expect(page()).toBe("de Hallo");
    });
});

describe("a language that ships with the page", () => {
    it("shows at once and draws again when the shared strings arrive", async () => {
        const app = createI18n({
            languages: createLanguageSet(["en", "hi"], "en"),
            dictionaries: { en: { hello: "Hello" }, hi: { hello: "नमस्ते" } },
            fallbackLanguage: "en",
            storageKey: "shared-language",
            explicitKey: "shared-language-explicit",
        });
        let drawn = 0;
        function Page() {
            const { setLanguage, t } = app.useLanguage();
            drawn += 1;
            return <button onClick={() => setLanguage("hi")}>{t("hello")}</button>;
        }
        localStorage.clear();
        setNavigatorLanguages(["en"]);
        render(
            <app.LanguageProvider>
                <Page />
            </app.LanguageProvider>,
        );
        act(() => screen.getByRole("button").click());
        expect(screen.getByRole("button").textContent).toBe("नमस्ते");
        const before = drawn;
        await vi.waitFor(() => expect(drawn).toBeGreaterThan(before));
        cleanup();
    });
});
