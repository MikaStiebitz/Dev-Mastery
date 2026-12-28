import type { SeasonId } from "./seasons";

/**
 * The styles of the seasonal layer. They are injected by `<SeasonalDecor>` (one <style> element, only
 * while a season is on), so no app needs to import a stylesheet and nothing is shipped to a page that
 * does not use it.
 *
 * Every navbar in the repo marks its <header> with `data-mastery-nav`. The trim hangs off that:
 * something on the bar itself (snow, cobwebs) and something strung below it (lights or
 * pumpkin lanterns that pulse on two pseudo-elements, pennants, leaves). All of it ignores the pointer.
 */

const svg = (markup: string, width: number, height: number): string =>
    `url("data:image/svg+xml,${encodeURIComponent(
        `<svg xmlns='http://www.w3.org/2000/svg' width='${width}' height='${height}' viewBox='0 0 ${width} ${height}'>${markup}</svg>`,
    )}")`;

/** Lumps of a colour along the top edge of the bar: snow. */
function cap(fill: string, shade: string): string {
    const lumps: Array<[number, number]> = [
        [10, 4],
        [26, 6.5],
        [46, 3.5],
        [60, 5],
        [80, 7],
        [102, 4],
        [118, 5.5],
        [134, 3.5],
    ];
    const shadow = lumps.map(([x, r]) => `<circle cx='${x}' cy='4.5' r='${r}' fill='${shade}'/>`).join("");
    const body = lumps.map(([x, r]) => `<circle cx='${x}' cy='3' r='${r}' fill='${fill}'/>`).join("");
    return svg(
        `${shadow}<rect y='0' width='140' height='4' fill='${shade}'/>${body}<rect width='140' height='3' fill='${fill}'/>`,
        140,
        14,
    );
}

/**
 * A string of lights: a wire sagging between hooks every 40px with a bulb at the bottom of each sag.
 * Two layers share one wire: the first draws the wire and the bulbs of the even sags, the second only
 * the odd ones, so the two can pulse against each other.
 */
function lights(layer: "a" | "b", colors: readonly [string, string], wire: string): string {
    const bulb = (x: number, color: string) =>
        `<circle cx='${x}' cy='9' r='6' fill='${color}' opacity='.22'/>` +
        `<rect x='${x - 1.6}' y='5.2' width='3.2' height='2.4' rx='.8' fill='${wire}'/>` +
        `<ellipse cx='${x}' cy='10' rx='2.6' ry='3.4' fill='${color}'/>`;
    const sags = [0, 40, 80, 120].map(x => `Q${x + 20} 11 ${x + 40} 1`).join(" ");
    const xs = layer === "a" ? [20, 100] : [60, 140];
    return svg(
        (layer === "a" ? `<path d='M0 1 ${sags}' fill='none' stroke='${wire}' stroke-width='1.3'/>` : "") +
            bulb(xs[0]!, colors[0]) +
            bulb(xs[1]!, colors[1]),
        160,
        20,
    );
}

/** A wire sagging between hooks every 40px; `hang(x)` draws what hangs from the bottom of each sag. */
function garland(wire: string, hang: (x: number, index: number) => string, height: number): string {
    const sags = [0, 40, 80, 120].map(x => `Q${x + 20} 11 ${x + 40} 1`).join(" ");
    const hung = [20, 60, 100, 140].map(hang).join("");
    return svg(`<path d='M0 1 ${sags}' fill='none' stroke='${wire}' stroke-width='1.3'/>${hung}`, 160, height);
}

/** Halloween's lights are little pumpkin lanterns, on the same two pulsing layers. */
function lanterns(layer: "a" | "b"): string {
    const wire = "#4a3a58";
    const pumpkin = (x: number) =>
        `<circle cx='${x}' cy='12.5' r='9' fill='#ff8a1f' opacity='.2'/>` +
        `<rect x='${x - 1}' y='5' width='2' height='3' rx='.8' fill='#6fae3a'/>` +
        `<ellipse cx='${x - 3}' cy='12.5' rx='4' ry='5' fill='#e96f0c'/>` +
        `<ellipse cx='${x + 3}' cy='12.5' rx='4' ry='5' fill='#e96f0c'/>` +
        `<ellipse cx='${x}' cy='12.5' rx='4' ry='5.4' fill='#ff8a1f'/>` +
        `<path d='M${x - 4} 10l2.8 0l-1.4 2.2zM${x + 4} 10l-2.8 0l1.4 2.2zM${x - 4} 14.2l2 1.4l2-1.1l2 1.1l2-1.4l-1.4 3.1l-5.2 0z' fill='#ffe27a'/>`;
    const xs = layer === "a" ? [20, 100] : [60, 140];
    const sags = [0, 40, 80, 120].map(x => `Q${x + 20} 11 ${x + 40} 1`).join(" ");
    return svg(
        (layer === "a" ? `<path d='M0 1 ${sags}' fill='none' stroke='${wire}' stroke-width='1.3'/>` : "") +
            pumpkin(xs[0]!) +
            pumpkin(xs[1]!),
        160,
        20,
    );
}

/** Party pennants for summer. */
function bunting(): string {
    const colors = ["#ff6b6b", "#ffd23f", "#4cc9f0", "#7ee081"];
    return garland("#6d6a80", (x, i) => `<path d='M${x - 8} 5.5L${x + 8} 5.5L${x} 19z' fill='${colors[i]}'/>`, 20);
}

/** Autumn leaves hung up along the wire. */
function leafString(): string {
    const colors = ["#ff9a3c", "#e4572e", "#f2c14e", "#c97b2a"];
    const tilts = [-18, 14, -8, 22];
    return garland(
        "#6b5236",
        (x, i) =>
            `<g transform='rotate(${tilts[i]} ${x} 6)'><path d='M${x} 6Q${x + 7} 10 ${x} 19Q${x - 7} 10 ${x} 6z' fill='${colors[i]}'/>` +
            `<path d='M${x} 5.5L${x} 16' stroke='#7a4a1d' stroke-width='.9'/></g>`,
        20,
    );
}

/** Spring blossoms hung up along the wire. */
function blossoms(): string {
    const colors = ["#ffc2d9", "#fff0f5", "#ffadc7", "#ffd6e7"];
    return garland(
        "#5f7a52",
        (x, i) =>
            [0, 72, 144, 216, 288]
                .map(
                    turn =>
                        `<ellipse cx='${x}' cy='8.6' rx='2.4' ry='3.6' fill='${colors[i]}' transform='rotate(${turn} ${x} 12)'/>`,
                )
                .join("") + `<circle cx='${x}' cy='12' r='2' fill='#ffd23f'/>`,
        20,
    );
}

/** A cobweb in a top corner of the bar (`flip` for the right-hand one). */
function cobweb(flip: boolean): string {
    const threads =
        "M0 0L58 4M0 0L48 28M0 0L26 46M0 0L4 56" +
        "M20 1.4Q15 8 16 10Q9 11 9 16Q4 15 1.4 20" +
        "M38 2.6Q29 14 31 18Q19 20 18 31Q9 28 2.6 37" +
        "M55 3.8Q42 20 45 26Q28 30 25 44Q14 40 3.8 53";
    return svg(
        `<g ${flip ? "transform='matrix(-1 0 0 1 60 0)'" : ""}><path d='${threads}' fill='none' stroke='#cfc6e6' stroke-width='.8' opacity='.5'/></g>`,
        60,
        58,
    );
}

interface Trim {
    /** Painted on the bar itself. */
    bar: { image: string; repeat: string; position: string } | null;
    layerA: string | null;
    layerB: string | null;
    /** Whether the two layers pulse against each other (lights) or hang still. */
    glow: boolean;
}

/** Lumps along the whole top edge. */
const along = (image: string): Trim["bar"] => ({ image, repeat: "repeat-x", position: "0 0" });

const TRIMS: Record<SeasonId, Trim> = {
    christmas: {
        bar: along(cap("#f6f9ff", "#aebfe0")),
        layerA: lights("a", ["#ff4d5e", "#4cc9f0"], "#46604f"),
        layerB: lights("b", ["#ffd23f", "#5be37d"], "#46604f"),
        glow: true,
    },
    newyear: {
        bar: null,
        layerA: lights("a", ["#ffd23f", "#fff2c2"], "#6b5a2e"),
        layerB: lights("b", ["#c77dff", "#4cc9f0"], "#6b5a2e"),
        glow: true,
    },
    halloween: {
        bar: { image: `${cobweb(false)},${cobweb(true)}`, repeat: "no-repeat", position: "left top,right top" },
        layerA: lanterns("a"),
        layerB: lanterns("b"),
        glow: true,
    },
    spring: { bar: null, layerA: blossoms(), layerB: null, glow: false },
    summer: { bar: null, layerA: bunting(), layerB: null, glow: false },
    autumn: { bar: null, layerA: leafString(), layerB: null, glow: false },
};

export const SEASONAL_STYLE_ID = "mastery-seasonal-css";

export function seasonalCss(): string {
    const rules: string[] = [
        // One layer below the sticky navbar: its menus open inside the bar's stacking context, so
        // snow drawn above the bar would fall over the menu text.
        `.mastery-decor-canvas{position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:calc(var(--z-sticky,30) - 1);}`,
        // The toggle. Its own look first, then where it sits: hanging from the navbar like an
        // ornament (the usual place), or a round button in the corner when a page has no navbar.
        `.mastery-decor-toggle{display:flex;align-items:center;justify-content:center;padding:0;border-radius:9999px;border:2px solid var(--color-gm-line,#4a3f66);background:var(--color-gm-night,#1d1530);color:#bfe3ff;cursor:pointer;transition:opacity .2s,translate .2s,border-color .15s;}`,
        `.mastery-decor-toggle:hover{border-color:var(--color-gm-grape-hi,#9a7bff);}`,
        `.mastery-decor-toggle:focus-visible{outline:3px solid var(--color-gm-cyan,#4cc9f0);outline-offset:2px;}`,
        `.mastery-decor-toggle svg{width:16px;height:16px;}`,
        `.mastery-decor-toggle[data-on="false"]{color:var(--color-gm-ink-dim,#8d84a8);}`,
        `.mastery-decor-toggle[data-on="false"] svg{opacity:.7;}`,
        `.mastery-decor-toggle[data-on="false"]::after{content:"";position:absolute;width:20px;height:2px;border-radius:2px;background:currentColor;transform:rotate(-45deg);}`,
        `.mastery-decor-toggle[data-placement="nav"]{position:absolute;top:calc(100% + 10px);inset-inline-end:max(12px,env(safe-area-inset-right));width:28px;height:28px;z-index:1;transform-origin:50% -10px;}`,
        // The hook it hangs from.
        `.mastery-decor-toggle[data-placement="nav"]::before{content:"";position:absolute;bottom:100%;left:50%;width:2px;height:10px;margin-left:-1px;background:var(--color-gm-line,#4a3f66);pointer-events:none;}`,
        // On phones the text starts closer to it: smaller and higher, it hangs in the margin above.
        `@media (max-width:639px){.mastery-decor-toggle[data-placement="nav"]{top:calc(100% + 4px);width:24px;height:24px;}.mastery-decor-toggle[data-placement="nav"]::before{height:4px;}}`,
        `.mastery-decor-toggle[data-placement="nav"][data-on="true"]{animation:mastery-decor-sway 4s ease-in-out infinite;}`,
        // An open menu starts right below the bar: the ornament would hang over its first entry.
        `[data-mastery-nav]:has([aria-expanded="true"]) .mastery-decor-toggle[data-placement="nav"]{opacity:0;pointer-events:none;}`,
        // Scrolled: content now passes under the bar, so the ornament steps aside (keyboard focus brings it back).
        `.mastery-decor-toggle[data-placement="nav"][data-scrolled="true"]:not(:focus-visible){opacity:0;translate:0 -10px;pointer-events:none;}`,
        `.mastery-decor-toggle[data-placement="corner"]{position:fixed;inset-inline-start:max(12px,env(safe-area-inset-left));bottom:max(12px,env(safe-area-inset-bottom));z-index:calc(var(--z-sticky,30) + 2);width:36px;height:36px;opacity:.85;}`,
        `.mastery-decor-toggle[data-placement="corner"]:hover,.mastery-decor-toggle[data-placement="corner"]:focus-visible{opacity:1;}`,
        `@keyframes mastery-decor-sway{0%,100%{rotate:-5deg}50%{rotate:5deg}}`,
        `@keyframes mastery-decor-glow-a{0%,100%{opacity:1}50%{opacity:.45}}`,
        `@keyframes mastery-decor-glow-b{0%,100%{opacity:.45}50%{opacity:1}}`,
    ];
    for (const [id, trim] of Object.entries(TRIMS) as Array<[SeasonId, Trim]>) {
        const root = `html[data-season-decor="${id}"] [data-mastery-nav]`;
        if (trim.bar) {
            const { image, repeat, position } = trim.bar;
            rules.push(
                `${root}{background-image:${image};background-repeat:${repeat};background-position:${position};}`,
            );
        }
        const string = (layer: string, animation: string) =>
            `content:"";position:absolute;inset-inline:0;top:calc(100% + 2px);height:20px;pointer-events:none;background-image:${layer};background-repeat:repeat-x;background-position:0 0;` +
            (trim.glow ? `animation:${animation} 3.2s ease-in-out infinite;` : "");
        if (trim.layerA) rules.push(`${root}::before{${string(trim.layerA, "mastery-decor-glow-a")}}`);
        if (trim.layerB) {
            rules.push(`${root}::after{${string(trim.layerB, "mastery-decor-glow-b")}}`);
        }
    }
    rules.push(
        `@media (prefers-reduced-motion: reduce){[data-mastery-nav]::before,[data-mastery-nav]::after,.mastery-decor-toggle{animation:none!important;}.mastery-decor-toggle{transition:none;}}`,
    );
    // Print and forced-colours users get no decoration on the page.
    rules.push(`@media print{.mastery-decor-canvas,.mastery-decor-toggle{display:none!important;}}`);
    return rules.join("\n");
}
