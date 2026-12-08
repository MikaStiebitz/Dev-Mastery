/**
 * How many of a bar's destinations fit in the room the bar has, so the rest can move into a "More"
 * menu from the end of the list, one at a time, instead of wrapping or clipping.
 *
 * `widths` are the natural widths of the destinations in priority order, `moreWidth` is the width of
 * the "More" button, `available` the room for both, `gap` the space between neighbours and `limit`
 * an upper bound on how many may show inline however much room there is. Returns how many to show
 * inline; 0 means not even one fits next to "More", and the caller shows a single menu button.
 */
export function computeFit(
    widths: readonly number[],
    moreWidth: number,
    available: number,
    gap: number,
    limit: number = Number.POSITIVE_INFINITY,
): number {
    const cap = Math.min(widths.length, Math.max(0, Math.floor(limit)));
    for (let count = cap; count > 0; count--) {
        let total = 0;
        for (let index = 0; index < count; index++) total += (widths[index] ?? 0) + (index > 0 ? gap : 0);
        if (count < widths.length) total += gap + moreWidth;
        if (total <= available) return count;
    }
    return 0;
}
