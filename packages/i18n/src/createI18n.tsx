"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";

import { isolateRuns, plainCode, withoutMarks } from "./bidi";
import { fillTemplate } from "./fillTemplate";
import { LanguageLoadContext, NO_LANGUAGE_LOAD, type LanguageLoad } from "./languageLoad";
import { textDirection, type KnownLanguage, type LanguageSet } from "./languages";
import { sharedCatalogs } from "./locales";
import { loadedCatalog, registerCatalog, textIn, type Catalog, type Localized } from "./text";
import { usePageTitle } from "./usePageTitle";

/**
 * The translation runtime every Mastery app shares. An app calls this once with its languages and
 * its dictionaries and gets a provider and a hook; the rules are the same everywhere:
 *
 * - the first render is always the default language, so the static export hydrates without a
 *   mismatch; an effect then switches to the stored or detected language;
 * - only a language the visitor picked is stored, and only once it is on screen; an auto-detected
 *   one is recomputed on every visit so a wrong guess never sticks;
 * - a picked language holds for every app on the same origin (devmastery.org and its `/git`, `/sql`,
 *   ...), not only for the app it was picked in;
 * - `t(key)` looks in the active language, then in the fallback language, then returns the key
 *   itself, so a missing string shows up in the UI instead of vanishing;
 * - a language can come from a catalog that is downloaded when it is first needed (`catalogs`). The
 *   provider switches only once the catalog is there, so the page never shows half a language, and
 *   says meanwhile what it waits for (./languageLoad);
 * - the strings of the shared packages (account dialog, app switcher, offline notices) come with it,
 *   from this package's own catalogs (./locales).
 */

export type Dictionary = Readonly<Record<string, string>>;

export interface LanguageContextType<Code extends string> {
    language: Code;
    setLanguage: (language: Code) => void;
    t: (key: string) => string;
}

/** The one language choice of an origin: the hub's own keys, written by every app. */
export const SHARED_LANGUAGE_KEY = "dev-mastery-language";
export const SHARED_LANGUAGE_EXPLICIT_KEY = "dev-mastery-language-explicit";

/** What a browser tab says: a string of the interface, texts of the content, and the app they are from. */
export interface PageTitleProps<Key extends string = string> {
    /** The key of the title, with `{course}` in it filled from `course`. */
    id?: Key;
    course?: Localized;
    /** Titles of the content, such as the level and its course. */
    texts?: readonly (string | Localized)[];
    /** The name of the app behind the title; left out where the title says it already. */
    app?: string;
}

export interface I18nOptions<Code extends KnownLanguage> {
    languages: LanguageSet<Code>;
    /** The strings that ship with the page. A language without an entry here needs a catalog. */
    dictionaries: Readonly<Partial<Record<Code, Dictionary>>>;
    /**
     * Languages downloaded on demand: `{ es: () => import("~/locales/es.json") }`. A catalog holds the
     * interface strings and the content texts (see `localize` in ./text).
     */
    catalogs?: Readonly<Partial<Record<Code, () => Promise<{ default: Catalog }>>>>;
    /** Where a missing key is looked up next. Usually English. */
    fallbackLanguage: NoInfer<Code>;
    /** localStorage key for the chosen language, and for the marker that the visitor chose it. */
    storageKey: string;
    explicitKey: string;
    /**
     * Languages that older versions stored without the visitor choosing them. A stored value of one
     * of these without the explicit marker is ignored.
     */
    legacyGuessedLanguages?: readonly NoInfer<Code>[];
}

export function createI18n<Code extends KnownLanguage>(options: I18nOptions<Code>) {
    const { languages, dictionaries, fallbackLanguage, storageKey, explicitKey } = options;
    const legacyGuessed = options.legacyGuessedLanguages ?? [];
    const catalogs: Partial<Record<Code, () => Promise<{ default: Catalog }>>> = { ...options.catalogs };
    const LanguageContext = createContext<LanguageContextType<Code> | undefined>(undefined);

    /** The visitor's choices, the one that counts first. */
    const readStoredLanguages = (): Code[] => {
        const stored: Code[] = [];
        try {
            // The last choice made anywhere on this origin, if this app speaks that language
            const shared = localStorage.getItem(SHARED_LANGUAGE_KEY);
            if (languages.isLanguage(shared) && localStorage.getItem(SHARED_LANGUAGE_EXPLICIT_KEY) === "1") {
                stored.push(shared);
            }
            const saved = localStorage.getItem(storageKey);
            const explicit = localStorage.getItem(explicitKey) === "1";
            if (languages.isLanguage(saved) && (explicit || !legacyGuessed.includes(saved))) stored.push(saved);
        } catch {
            // Storage unavailable (private mode): nothing was chosen
        }
        return stored;
    };

    const storeLanguage = (language: Code) => {
        try {
            localStorage.setItem(storageKey, language);
            localStorage.setItem(explicitKey, "1");
            localStorage.setItem(SHARED_LANGUAGE_KEY, language);
            localStorage.setItem(SHARED_LANGUAGE_EXPLICIT_KEY, "1");
        } catch {
            // Storage unavailable (private mode); the choice lasts for this session
        }
    };

    /** Languages whose catalog could not be loaded since the page was opened. */
    const failed = new Set<Code>();

    /**
     * The bundler remembers a failed import, so only a new page can ask for that catalog again. The
     * language waits for it in the tab's own storage: the stored choice changes only once it is on
     * screen. No page reloads without a pick, so a file that is really missing never makes a loop.
     */
    const retryKey = `${storageKey}-retry`;
    const reloadFor = (language: Code) => {
        try {
            if (sessionStorage.getItem(retryKey) === language) return;
            sessionStorage.setItem(retryKey, language);
        } catch {
            return;
        }
        location.reload();
    };
    /** The language the page was loaded anew for, if it was. It is asked for once. */
    const takeRetry = (): Code | null => {
        try {
            const language = sessionStorage.getItem(retryKey);
            sessionStorage.removeItem(retryKey);
            return languages.isLanguage(language) ? language : null;
        } catch {
            return null;
        }
    };

    /**
     * With the marks that keep values and code upright, unless the text still waits for its values: which
     * of them belong together is only known with the values in it, so `fillTemplate` sets the marks then.
     */
    const shown = (text: string, language: Code): string =>
        /\{[a-z]\w*\}/i.test(text) ? text : isolateRuns(text, language);

    const translate = (language: Code, key: string): string => {
        const own = dictionaries[language]?.[key] ?? loadedCatalog(language)?.ui[key];
        if (own) return shown(own, language);
        if (language !== fallbackLanguage) {
            const fallback = dictionaries[fallbackLanguage]?.[key];
            if (fallback) return shown(fallback, language);
        }
        return key;
    };

    /** True when the language can be shown right now: it needs no catalog, or its catalog is loaded. */
    const isReady = (language: Code) => !catalogs[language] || loadedCatalog(language) !== undefined;

    /**
     * Downloads a language's catalogs, once: the app's and the shared packages'. Rejects when the
     * app's cannot be loaded (offline, never seen before). Without the shared one the account dialog
     * and the notices are English until the next try, which is no reason to refuse the language.
     */
    const loadLanguage = async (language: Code): Promise<void> => {
        if (loadedCatalog(language)) return;
        const [own, shared] = await Promise.all([
            catalogs[language]?.(),
            sharedCatalogs[language]?.().catch(() => undefined),
        ]);
        if (!own && !shared) return;
        registerCatalog(language, {
            ui: { ...shared?.default.ui, ...own?.default.ui },
            text: { ...shared?.default.text, ...own?.default.text },
        });
    };

    function LanguageProvider({ children }: { children: ReactNode }) {
        // Start in the default language; the effect below switches to the saved or detected one.
        const [language, setLanguageState] = useState<Code>(languages.DEFAULT_LANGUAGE);

        // Counts the catalogs that arrived after their language was already on screen
        const [arrived, setArrived] = useState(0);

        // The picked language that is not on screen yet, for the language menu
        const [load, setLoad] = useState<LanguageLoad>(NO_LANGUAGE_LOAD);

        // The language asked for last wins, whichever catalog arrives first. `otherwise` is what the page
        // tries instead, in this order, when the catalog cannot be loaded.
        const wanted = useRef<Code | null>(null);
        const show = useCallback((next: Code, picked = false, otherwise: readonly Code[] = []) => {
            const display = () => {
                setLanguageState(next);
                takeRetry();
                if (!picked) return;
                storeLanguage(next);
                setLoad(NO_LANGUAGE_LOAD);
            };
            wanted.current = next;
            const shownAtOnce = isReady(next);
            if (shownAtOnce) display();
            else if (picked) setLoad({ loading: next, failed: null });
            if (loadedCatalog(next)) return;
            const failedBefore = failed.has(next);
            loadLanguage(next).then(
                () => {
                    if (wanted.current !== next) return;
                    if (!shownAtOnce) display();
                    else if (loadedCatalog(next)) setArrived(count => count + 1);
                },
                () => {
                    // Not downloadable right now: the page stays in the language it is in, and so does
                    // the stored choice, or the next start without a connection would be in English
                    failed.add(next);
                    if (wanted.current !== next) return;
                    if (picked) setLoad({ loading: null, failed: next });
                    const [instead, ...rest] = otherwise;
                    if (instead) show(instead, false, rest);
                    else if (picked && failedBefore && navigator.onLine !== false) reloadFor(next);
                },
            );
        }, []);

        useEffect(() => {
            let timeZone: string | undefined;
            try {
                timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone;
            } catch {
                // Without a timezone we rely on the browser language alone
            }
            const browserLanguages = navigator.languages?.length ? navigator.languages : [navigator.language];
            const detected = languages.detectLanguage(browserLanguages.filter(Boolean), timeZone);

            const retry = takeRetry();
            const [first = detected, ...rest] = new Set([...readStoredLanguages(), detected]);
            show(first, first === retry, rest);
            // The page was loaded anew for this one: until it is there the page reads as before
            if (retry && retry !== first) show(retry, true, [first, ...rest]);
        }, [show]);

        // Remember the language only when the visitor chooses it
        const setLanguage = useCallback((next: Code) => show(next, true), [show]);

        const t = useCallback((key: string) => translate(language, key), [language]);
        // A new object when a catalog arrives, so everything that reads the language draws again
        const value = useMemo(() => ({ language, setLanguage, t, arrived }), [language, setLanguage, t, arrived]);

        return (
            <LanguageContext.Provider value={value}>
                <LanguageLoadContext.Provider value={load}>{children}</LanguageLoadContext.Provider>
            </LanguageContext.Provider>
        );
    }

    function useLanguage(): LanguageContextType<Code> {
        const context = useContext(LanguageContext);
        if (!context) {
            throw new Error("useLanguage must be used within a LanguageProvider");
        }
        return context;
    }

    /** The same, or null outside a provider: for shared code that also renders in a bare test. */
    function useOptionalLanguage(): LanguageContextType<Code> | null {
        return useContext(LanguageContext) ?? null;
    }

    /** The tab title of a page. In the default language it stays the one of the static page. */
    function PageTitle({ id, course, texts = [], app }: PageTitleProps) {
        const { language, t } = useLanguage();
        const heading = id && fillTemplate(t(id), course ? { course: textIn(course, language) } : {}, language);
        const parts = [heading, ...texts.map(text => textIn(text, language)), app].filter(part => part !== undefined);
        const title = parts.map(part => withoutMarks(plainCode(part, language))).join(" · ");
        usePageTitle(language === languages.DEFAULT_LANGUAGE ? null : title);
        return null;
    }

    return { LanguageProvider, useLanguage, useOptionalLanguage, translate, loadLanguage, PageTitle };
}

/**
 * Keeps `<html lang>` and `<html dir>` in step with the chosen language: for screen readers, for
 * hyphenation, and for the layout, which follows the direction (Persian reads right to left).
 */
export function useDocumentLanguage(language: string): void {
    useEffect(() => {
        document.documentElement.lang = language;
        document.documentElement.dir = textDirection(language);
    }, [language]);
}
