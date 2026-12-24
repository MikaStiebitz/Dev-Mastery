"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";

import { isolateRuns } from "./bidi";
import { textDirection, type KnownLanguage, type LanguageSet } from "./languages";
import { sharedCatalogs } from "./locales";
import { loadedCatalog, registerCatalog, type Catalog } from "./text";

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
 *   provider switches only once the catalog is there, so the page never shows half a language;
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

    const readStoredLanguage = (): Code | null => {
        try {
            // The last choice made anywhere on this origin, if this app speaks that language
            const shared = localStorage.getItem(SHARED_LANGUAGE_KEY);
            if (languages.isLanguage(shared) && localStorage.getItem(SHARED_LANGUAGE_EXPLICIT_KEY) === "1") {
                return shared;
            }
            const saved = localStorage.getItem(storageKey);
            if (!languages.isLanguage(saved)) return null;
            const explicit = localStorage.getItem(explicitKey) === "1";
            if (!explicit && legacyGuessed.includes(saved)) return null;
            return saved;
        } catch {
            return null;
        }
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
     * The bundler remembers a failed import, so only a new page can ask for that catalog again. Once per
     * tab and language until the language has been shown: a file that is really missing never makes a loop.
     */
    const retryKey = `${storageKey}-retry`;
    const reloadFor = (language: Code) => {
        try {
            if (sessionStorage.getItem(retryKey) === language) return;
            sessionStorage.setItem(retryKey, language);
        } catch {
            return;
        }
        storeLanguage(language);
        location.reload();
    };
    const forgetRetry = (language: Code) => {
        try {
            if (sessionStorage.getItem(retryKey) === language) sessionStorage.removeItem(retryKey);
        } catch {
            // Without session storage nothing was reloaded either
        }
    };

    const translate = (language: Code, key: string): string => {
        const own = dictionaries[language]?.[key] ?? loadedCatalog(language)?.ui[key];
        if (own) return isolateRuns(own, language);
        if (language !== fallbackLanguage) {
            const fallback = dictionaries[fallbackLanguage]?.[key];
            if (fallback) return isolateRuns(fallback, language);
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

        // The language asked for last wins, whichever catalog arrives first
        const wanted = useRef<Code | null>(null);
        const show = useCallback((next: Code, picked = false) => {
            const display = () => {
                setLanguageState(next);
                forgetRetry(next);
                if (picked) storeLanguage(next);
            };
            wanted.current = next;
            const shownAtOnce = isReady(next);
            if (shownAtOnce) display();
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
                    if (picked && failedBefore && wanted.current === next && navigator.onLine !== false) {
                        reloadFor(next);
                    }
                },
            );
        }, []);

        useEffect(() => {
            const saved = readStoredLanguage();
            if (saved) {
                show(saved);
                return;
            }

            let timeZone: string | undefined;
            try {
                timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone;
            } catch {
                // Without a timezone we rely on the browser language alone
            }
            const browserLanguages = navigator.languages?.length ? navigator.languages : [navigator.language];
            show(languages.detectLanguage(browserLanguages.filter(Boolean), timeZone));
        }, [show]);

        // Remember the language only when the visitor chooses it
        const setLanguage = useCallback((next: Code) => show(next, true), [show]);

        const t = useCallback((key: string) => translate(language, key), [language]);
        // A new object when a catalog arrives, so everything that reads the language draws again
        const value = useMemo(() => ({ language, setLanguage, t, arrived }), [language, setLanguage, t, arrived]);

        return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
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

    return { LanguageProvider, useLanguage, useOptionalLanguage, translate, loadLanguage };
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
