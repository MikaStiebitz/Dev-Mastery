/**
 * Scroll the first of these that is on the page (rendered, not `display: none`) into view, by as little
 * as it takes. Feedback often appears outside the viewport (under the fold on a laptop, above the editor
 * on a phone); pressing a button and seeing nothing change reads as "it is broken".
 */
export function revealFirst(...candidates: readonly (Element | null | undefined)[]): void {
    const target = candidates.find(candidate => candidate && candidate.getClientRects().length > 0);
    if (!target) return;
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    target.scrollIntoView({ block: "nearest", behavior: calm ? "auto" : "smooth" });
}
