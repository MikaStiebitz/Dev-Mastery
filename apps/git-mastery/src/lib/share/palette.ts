/**
 * The arcade palette in sRGB, for drawing share cards on a canvas.
 *
 * The app's tokens are `oklch()` values in the shared design system
 * (packages/ui/src/styles/tokens.css). Canvas fill styles do not accept them in every browser a
 * shared image is made in, and a card that silently falls back to black is worse
 * than a hex value that has to be kept in step — so these are the same tokens converted once, and
 * `palette.test.ts` converts tokens.css again and fails if the two ever drift apart.
 */
export const SHARE_COLORS = {
    void: "#0C091F",
    night: "#171130",
    deep: "#251A47",
    line: "#443969",
    grape: "#6222B6",
    grapeHi: "#9455EF",
    grapeEdge: "#360D6F",
    lime: "#B7F652",
    limeEdge: "#58A228",
    coral: "#FF7979",
    coralEdge: "#B3363D",
    cyan: "#44DDFB",
    cyanEdge: "#0089AB",
    gold: "#FDC94B",
    goldEdge: "#B77610",
    ink: "#F5F4FD",
    inkSoft: "#CECAE6",
    inkDim: "#A59FC2",
} as const;

export type ShareColor = (typeof SHARE_COLORS)[keyof typeof SHARE_COLORS];

export { SHARE_COLOR_TOKENS } from "@mastery/ui/share/palette";
