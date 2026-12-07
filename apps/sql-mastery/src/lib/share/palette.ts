import type { SharePalette } from "@mastery/ui/share/palette";

/**
 * "Tiefsee" in sRGB, for drawing share cards on a canvas (see packages/ui/src/share/palette.ts for
 * why a hex copy exists). The values mirror styles/theme.css; test/share.test.tsx converts that
 * file again and fails when a token is retuned without this palette. Role names are Git Mastery's:
 * `lime` is the mint of "go", `cyan` the amber signature, `grape` the cobalt main colour.
 */
export const SHARE_COLORS: SharePalette = {
    void: "#030D1B",
    night: "#05162C",
    deep: "#092343",
    line: "#234067",
    grape: "#2456D3",
    grapeHi: "#4A91F8",
    grapeEdge: "#112879",
    lime: "#52F0BE",
    limeEdge: "#009778",
    coral: "#FE6270",
    coralEdge: "#AF283D",
    cyan: "#FFAE3B",
    cyanEdge: "#C3610D",
    gold: "#F9DF5C",
    goldEdge: "#B18E15",
    ink: "#F0F6FC",
    inkSoft: "#C1D3E8",
    inkDim: "#95AAC4",
};
