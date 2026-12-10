import type { SharePalette } from "@mastery/ui/share/palette";

/**
 * "Glasfaser" in sRGB, for drawing share cards on a canvas (see packages/ui/src/share/palette.ts
 * for why a hex copy exists). The values mirror styles/theme.css. Role names are shared by all
 * apps: here `cyan` is the aqua-fibre signature, `grape` the violet patch cable and `lime` the
 * link-LED green of "go".
 */
export const SHARE_COLORS: SharePalette = {
    void: "#130712",
    night: "#200F1F",
    deep: "#2F182D",
    line: "#533252",
    grape: "#813B91",
    grapeHi: "#CF8DE4",
    grapeEdge: "#4B1C4E",
    lime: "#90F07A",
    limeEdge: "#419547",
    coral: "#FF6557",
    coralEdge: "#AF2B25",
    cyan: "#45E8E8",
    cyanEdge: "#00939A",
    gold: "#F9B64F",
    goldEdge: "#AA6A00",
    ink: "#FAF2F9",
    inkSoft: "#DDCADA",
    inkDim: "#BDA5BA",
};
