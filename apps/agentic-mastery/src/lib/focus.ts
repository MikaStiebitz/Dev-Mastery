/**
 * Where the keyboard is after the screen changed under it. A button that vanishes or turns disabled
 * drops focus to the top of the page: the next Tab then starts in the navigation and a screen reader
 * goes silent. `reveal` puts focus on what just appeared and makes sure its start is on screen.
 */

/** Room for the sticky header; a block starting above this line starts off screen. */
const HEADER = 88;

export function reveal(container: HTMLElement | null, target: HTMLElement | null = container): void {
    if (!container || typeof window === "undefined") return;
    const reduced = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;
    const { top } = container.getBoundingClientRect();
    if (top < HEADER || top > window.innerHeight * 0.5) {
        // jsdom (the tests) has no scrollIntoView.
        container.scrollIntoView?.({ block: "start", behavior: reduced ? "auto" : "smooth" });
    }
    target?.focus({ preventScroll: true });
}

/** The first control a learner can use inside a block: for a new question, its first choice. */
export function firstControl(container: HTMLElement | null): HTMLElement | null {
    return container?.querySelector<HTMLElement>("input:not(:disabled), button:not(:disabled)") ?? null;
}
