/**
 * The colours a share card is drawn in, in sRGB.
 *
 * Every Mastery app has the same colour roles (`gm-void` … `gm-ink-dim`) with its own tones, so a
 * card palette has the same keys in every app and only the hex values differ. The design tokens
 * are `oklch()`, which not every canvas accepts, so an app keeps a hex copy next to its card code
 * and a test (see `oklchToRgb`) converts the app's CSS again and fails if the two drift apart.
 */
export interface SharePalette {
    void: string;
    night: string;
    deep: string;
    line: string;
    grape: string;
    grapeHi: string;
    grapeEdge: string;
    lime: string;
    limeEdge: string;
    coral: string;
    coralEdge: string;
    cyan: string;
    cyanEdge: string;
    gold: string;
    goldEdge: string;
    ink: string;
    inkSoft: string;
    inkDim: string;
}

/** Which design token each palette entry mirrors, so a parity test knows what to compare. */
export const SHARE_COLOR_TOKENS: Record<keyof SharePalette, string> = {
    void: "gm-void",
    night: "gm-night",
    deep: "gm-deep",
    line: "gm-line",
    grape: "gm-grape",
    grapeHi: "gm-grape-hi",
    grapeEdge: "gm-grape-edge",
    lime: "gm-lime",
    limeEdge: "gm-lime-edge",
    coral: "gm-coral",
    coralEdge: "gm-coral-edge",
    cyan: "gm-cyan",
    cyanEdge: "gm-cyan-edge",
    gold: "gm-gold",
    goldEdge: "gm-gold-edge",
    ink: "gm-ink",
    inkSoft: "gm-ink-soft",
    inkDim: "gm-ink-dim",
};

/** OKLCH → sRGB, per Björn Ottosson's reference matrices, gamma-encoded and clamped to 0–255. */
export function oklchToRgb([lightness, chroma, hue]: [number, number, number]): [number, number, number] {
    const radians = (hue * Math.PI) / 180;
    const a = chroma * Math.cos(radians);
    const b = chroma * Math.sin(radians);
    const l = (lightness + 0.3963377774 * a + 0.2158037573 * b) ** 3;
    const m = (lightness - 0.1055613458 * a - 0.0638541728 * b) ** 3;
    const s = (lightness - 0.0894841775 * a - 1.291485548 * b) ** 3;
    const linear = [
        4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
        -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
        -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s,
    ];
    const encode = (x: number) => {
        const v = Math.max(0, Math.min(1, x));
        return Math.round((v <= 0.0031308 ? 12.92 * v : 1.055 * v ** (1 / 2.4) - 0.055) * 255);
    };
    return linear.map(encode) as [number, number, number];
}

export function hexToRgb(hex: string): [number, number, number] {
    const value = Number.parseInt(hex.slice(1), 16);
    return [(value >> 16) & 255, (value >> 8) & 255, value & 255];
}

/** Reads `--color-<token>: oklch(L C H)` from a stylesheet. The last declaration wins, like in CSS. */
export function readOklchToken(css: string, token: string): [number, number, number] {
    const all = [
        ...css.matchAll(new RegExp(`--color-${token}:\\s*oklch\\(([\\d.]+)\\s+([\\d.]+)\\s+([\\d.]+)\\)`, "g")),
    ];
    const match = all[all.length - 1];
    if (!match) throw new Error(`--color-${token} is not an oklch() token`);
    return [Number(match[1]), Number(match[2]), Number(match[3])];
}
