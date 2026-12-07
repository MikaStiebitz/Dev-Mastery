import type { PosterTheme } from "@mastery/ui/share/poster";

import { SITE_URL } from "~/env";

import { drawAgenticMark } from "./mark";
import { SHARE_COLORS } from "./palette";

/** Agentic Mastery's poster: Aurora colours, the bot mark on an orchid keycap, the site's address. */
export const AGENTIC_POSTER_THEME: PosterTheme = {
    colors: SHARE_COLORS,
    brandName: "AgenticMastery",
    host: SITE_URL.replace(/^https?:\/\//, ""),
    drawMark: drawAgenticMark,
    markKeycap: { face: SHARE_COLORS.cyan, edge: SHARE_COLORS.cyanEdge },
};
