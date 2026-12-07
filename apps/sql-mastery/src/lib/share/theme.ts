import type { PosterTheme } from "@mastery/ui/share/poster";

import { SITE_URL } from "~/lib/site";

import { drawSqlMark } from "./mark";
import { SHARE_COLORS } from "./palette";

/** SQL Mastery's poster: Tiefsee colours, the database mark on an amber keycap, the site's host. */
export const SQL_POSTER_THEME: PosterTheme = {
    colors: SHARE_COLORS,
    brandName: "SQLMastery",
    host: SITE_URL.replace(/^https?:\/\//, ""),
    drawMark: drawSqlMark,
    markKeycap: { face: SHARE_COLORS.cyan, edge: SHARE_COLORS.cyanEdge },
};
