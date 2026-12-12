/**
 * Scrolls the result of a check into view when it is off screen: on a phone the tests sit a full
 * screen away from the button that started them. Nothing moves when the element is already visible,
 * and nothing glides for people who asked for less motion.
 */
export function showResults(element: Element | null): void {
    if (!element) return;
    const reduced = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;
    element.scrollIntoView({ block: "nearest", behavior: reduced ? "auto" : "smooth" });
}
