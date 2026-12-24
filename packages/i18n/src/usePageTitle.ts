"use client";

import { useEffect } from "react";

/** The title set here last, and the page's own, as its static HTML carries it: in English. */
let shown: string | null = null;
let own = "";

/**
 * The browser tab in the language of the page. One static page serves every language, so its title is
 * translated in the browser; `null` shows the page's own title. Next writes that one again when it
 * hydrates and on every navigation, so setting the title once is not enough: this follows `<title>`.
 */
export function usePageTitle(title: string | null): void {
    useEffect(() => {
        const apply = () => {
            if (document.title !== shown) own = document.title;
            shown = title ?? own;
            if (document.title !== shown) document.title = shown;
        };
        apply();
        const observer = new MutationObserver(apply);
        observer.observe(document.head, { childList: true, subtree: true, characterData: true });
        return () => observer.disconnect();
    }, [title]);
}
