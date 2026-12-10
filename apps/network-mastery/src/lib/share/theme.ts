import type { PosterTheme } from "@mastery/ui/share/poster";

import { SITE_URL } from "~/env";

import { drawNetworkMark } from "./mark";
import { SHARE_COLORS } from "./palette";

/** Network Mastery's poster: Glasfaser colours, the three-node mark on an aqua keycap, the site's address. */
export const NETWORK_POSTER_THEME: PosterTheme = {
    colors: SHARE_COLORS,
    brandName: "NetworkMastery",
    host: SITE_URL.replace(/^https?:\/\//, ""),
    drawMark: drawNetworkMark,
    markKeycap: { face: SHARE_COLORS.cyan, edge: SHARE_COLORS.cyanEdge },
};
