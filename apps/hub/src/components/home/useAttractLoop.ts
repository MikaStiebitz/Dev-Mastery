"use client";

import { useEffect, useRef } from "react";

/**
 * Runs an attract-mode screen in a loop: sets `data-demo-running` on the element (which starts the
 * CSS animations in globals.css), and after `cycleMs` takes it off and puts it back to replay.
 *
 * Without JavaScript, before hydration and with reduced motion the attribute is never set, so the
 * screen shows its finished state. Off screen the loop pauses.
 */
export function useAttractLoop<T extends HTMLElement>(cycleMs: number) {
    const ref = useRef<T>(null);
    useEffect(() => {
        const element = ref.current;
        if (!element) return;
        if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

        let timer: number | undefined;
        const start = () => {
            element.removeAttribute("data-demo-running");
            // Reading layout between removing and adding restarts every animation from the top.
            void element.offsetWidth;
            element.setAttribute("data-demo-running", "");
            timer = window.setTimeout(start, cycleMs);
        };
        const stop = () => {
            window.clearTimeout(timer);
            timer = undefined;
        };

        const observer = new IntersectionObserver(
            entries => {
                const visible = entries.some(entry => entry.isIntersecting);
                if (visible && timer === undefined) start();
                if (!visible) stop();
            },
            { threshold: 0.25 },
        );
        observer.observe(element);
        return () => {
            observer.disconnect();
            stop();
        };
    }, [cycleMs]);
    return ref;
}
