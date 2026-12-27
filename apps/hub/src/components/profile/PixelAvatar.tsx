/**
 * The player's sprite: a 7×7 pixel figure drawn from their username, mirrored down the middle like an
 * invader. The same name gives the same sprite, and no picture is uploaded or loaded from anywhere.
 */
export function PixelAvatar({ seed, className = "" }: { seed: string; className?: string }) {
    // FNV-1a, then a small generator: 4 columns × 7 rows decide the left half and the middle.
    let state = 2166136261;
    for (const char of seed.toLowerCase()) state = Math.imul(state ^ char.codePointAt(0)!, 16777619);
    const cells: [number, number][] = [];
    for (let y = 0; y < 7; y++) {
        for (let x = 0; x < 4; x++) {
            state = (Math.imul(state, 1664525) + 1013904223) | 0;
            // The middle column and rows are filled more often, so it reads as a figure and not as noise.
            const threshold = x === 3 || (y > 1 && y < 5) ? 0.62 : 0.46;
            if ((state >>> 8) / 0x1000000 < threshold) {
                cells.push([x, y]);
                if (x < 3) cells.push([6 - x, y]);
            }
        }
    }
    return (
        <svg viewBox="-1 -1 9 9" className={className} aria-hidden="true" shapeRendering="crispEdges">
            {cells.map(([x, y]) => (
                <rect key={`${x}-${y}`} x={x} y={y} width="1.02" height="1.02" fill="currentColor" />
            ))}
        </svg>
    );
}
