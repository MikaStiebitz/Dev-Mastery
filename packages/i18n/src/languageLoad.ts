"use client";

import { createContext, useContext } from "react";

/**
 * What became of the last language the visitor picked, while it is not on screen. A picked language
 * whose catalog has to be downloaded changes nothing on the page until it is there, so the language
 * menu says that it is on its way, or that it could not be had.
 *
 * A context of its own, without the app's language codes: the shared menu reads it wherever it stands,
 * and the texts of a page do not draw again because a download starts.
 */
export interface LanguageLoad {
    /** Picked, and its catalog is on its way. */
    readonly loading: string | null;
    /** Picked, and its catalog could not be loaded: offline, or the file is gone. */
    readonly failed: string | null;
}

export const NO_LANGUAGE_LOAD: LanguageLoad = { loading: null, failed: null };

export const LanguageLoadContext = createContext<LanguageLoad>(NO_LANGUAGE_LOAD);

/** The last picked language that is not on screen yet, set by the provider of `createI18n`. */
export const useLanguageLoad = (): LanguageLoad => useContext(LanguageLoadContext);
