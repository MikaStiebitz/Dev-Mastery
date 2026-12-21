"use client";

import { useCallback, useEffect, useRef, useState, type CSSProperties } from "react";

/**
 * Tells a scroll panel's reader that there is more below. A panel with a fixed height clips its last
 * line at the edge, and where scrollbars are hidden (macOS, phones) that looks like a layout bug, not
 * like a list that goes on. While content is hidden below, the bottom edge fades out; at the end it is
 * crisp again. Pass `style` to the scroll container together with `ref`.
 */
export function useScrollFade<T extends HTMLElement>() {
    const ref = useRef<T | null>(null);
    const [more, setMore] = useState(false);

    const measure = useCallback(() => {
        const el = ref.current;
        if (!el) return;
        setMore(el.scrollHeight - el.clientHeight - el.scrollTop > 4);
    }, []);

    // A callback ref, so it also measures when the panel mounts later (the tab switches back).
    const setRef = useCallback(
        (el: T | null) => {
            ref.current = el;
            if (el) measure();
        },
        [measure],
    );

    useEffect(() => {
        const el = ref.current;
        if (!el) return;
        el.addEventListener("scroll", measure, { passive: true });
        const observer = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(measure);
        observer?.observe(el);
        // The content grows and shrinks inside the panel (hints, files, the support card), so watch it too.
        for (const child of Array.from(el.children)) observer?.observe(child);
        const mutations = typeof MutationObserver === "undefined" ? null : new MutationObserver(measure);
        mutations?.observe(el, { childList: true, subtree: true });
        measure();
        return () => {
            el.removeEventListener("scroll", measure);
            observer?.disconnect();
            mutations?.disconnect();
        };
    }, [measure]);

    const style: CSSProperties | undefined = more
        ? {
              maskImage: "linear-gradient(to bottom, #000 calc(100% - 2.5rem), transparent)",
              WebkitMaskImage: "linear-gradient(to bottom, #000 calc(100% - 2.5rem), transparent)",
          }
        : undefined;

    return { ref: setRef, style };
}
