import type { SharePalette } from "@mastery/ui/share/palette";

/**
 * "Leiterplatte" in sRGB, for drawing share cards on a canvas (see packages/ui/src/share/palette.ts
 * for why a hex copy exists). The values mirror styles/theme.css. Role names are shared by all
 * apps: here `cyan` is the signal-yellow signature, `grape` the solder-mask green and `lime` the
 * mint of "go".
 */
export const SHARE_COLORS: SharePalette = {
    void: "#031008",
    night: "#051B10",
    deep: "#09281A",
    line: "#214933",
    grape: "#167645",
    grapeHi: "#5EBC7B",
    grapeEdge: "#003F1F",
    lime: "#42EFD8",
    limeEdge: "#009589",
    coral: "#FF6557",
    coralEdge: "#AF2B25",
    cyan: "#F3CF31",
    cyanEdge: "#A37800",
    gold: "#FDA856",
    goldEdge: "#B3621E",
    ink: "#F0F8F1",
    inkSoft: "#C4D7C8",
    inkDim: "#9AB2A1",
};
