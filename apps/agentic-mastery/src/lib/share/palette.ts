import type { SharePalette } from "@mastery/ui/share/palette";

/**
 * "Aurora" in sRGB, for drawing share cards on a canvas (see packages/ui/src/share/palette.ts for
 * why a hex copy exists). The values mirror styles/theme.css; test/share.test.tsx converts that
 * file again and fails when a token is retuned without this palette. Role names are shared by all
 * apps: here `cyan` is the orchid signature, `grape` the teal main colour and `lime` the green of "go".
 */
export const SHARE_COLORS: SharePalette = {
    void: "#000F10",
    night: "#001C1E",
    deep: "#002A2F",
    line: "#004B51",
    grape: "#007578",
    grapeHi: "#00B5B4",
    grapeEdge: "#003F42",
    lime: "#75F97F",
    limeEdge: "#1CA045",
    coral: "#FE674C",
    coralEdge: "#AF2D18",
    cyan: "#FF87D0",
    cyanEdge: "#B84086",
    gold: "#F9DF5C",
    goldEdge: "#B18E15",
    ink: "#EEF7F8",
    inkSoft: "#BBD7D9",
    inkDim: "#8BB0B2",
};
